"""Copiloto: lo que VIGÍA responde SIN Gemini, y las tarjetas que acompañan a cada respuesta.

    from app import copiloto
    copiloto.preguntas("S030")            # las preguntas con botón que tocan según el nivel de alerta de la zona
    copiloto.responder("ahora", "S030")   # la respuesta a una de ellas, en tarjetas
    copiloto.con_los_datos("S030")        # lo que se responde a una pregunta libre si Gemini no está disponible

Todo sale de herramientas.mi_zona, que solo lee data/ y la base de reportes: responde al instante, no gasta la
cuota de Gemini y no puede inventar nada. Los textos de "qué hacer" son los oficiales de gob.pe, sin cambios.

Una tarjeta es un trozo de la respuesta de mi_zona con su "tipo". La web las pinta con las mismas funciones que
la pantalla "Mi zona" (web/zona.js) y arma con ellas el texto para escuchar y para enviar:
    nivel      el nivel de alerta y el porqué (terreno, lluvia, aviso del SENAMHI)
    lista      recomendaciones oficiales para ir marcando
    lluvia     la lluvia prevista frente al umbral y el aviso del SENAMHI
    espacio    el espacio abierto más cercano, con su aclaración
    telefonos  los teléfonos de emergencia
"""
import re

from app import herramientas

# clave -> pregunta (hoy), pregunta en la simulación de 2023 (si cambia) y las tarjetas con que se responde
PREGUNTAS = {
    "estado": {"pregunta": "¿Cómo está mi zona hoy?", "en_simulacion": "¿Cómo estaba mi zona ese día?",
               "tarjetas": ["nivel"]},
    "porque": {"pregunta": "¿Por qué subió el nivel de mi zona?", "tarjetas": ["nivel"]},
    "preparar": {"pregunta": "¿Qué puedo preparar desde ahora?", "tarjetas": ["lista_antes"]},
    "ahora": {"pregunta": "¿Qué hago ahora?", "en_simulacion": "¿Qué había que hacer ese día?", "tarjetas": ["lista"]},
    "lluvia": {"pregunta": "¿Cuánta lluvia se espera?", "en_simulacion": "¿Cuánta lluvia se esperaba ese día?",
               "tarjetas": ["lluvia"]},
    "espacio": {"pregunta": "¿Dónde hay un espacio abierto cerca?", "tarjetas": ["espacio"]},
    "senales": {"pregunta": "¿Qué hago si ya está ocurriendo?", "tarjetas": ["lista_si_ocurre", "telefonos"]},
}
# Las preguntas que se ofrecen según el nivel de alerta de la zona (la API responde cualquiera de las de arriba)
POR_NIVEL = {
    "normal": ["estado", "preparar", "espacio", "lluvia"],
    "atención": ["porque", "ahora", "espacio", "senales"],
    "alerta": ["porque", "ahora", "espacio", "senales"],
    "alerta alta": ["porque", "ahora", "espacio", "senales"],
}
ORDEN = ["nivel", "lista", "lluvia", "espacio", "telefonos"]   # en una respuesta del chat, de arriba abajo
SIN_IA = ("El asistente de IA no está disponible en este momento. Te respondo con los datos de {sector}, "
          "sin la redacción de la IA.")

_DE_LA_SIMULACION = ("repeticion", "fecha_simulada", "repeticion_nota", "hubo_huaicos_en_el_distrito")
_DE_LA_GUIA = ("hay_dato", "peligro", "nivel", "recomendaciones", "nota", "fuente", "url", "hora_dato")


# ------------------------------ tarjetas ------------------------------

def _guia(guia: dict) -> dict:
    """Las recomendaciones oficiales tal como las devuelve herramientas.que_hacer, con las primeras como "acciones"."""
    if not guia.get("hay_dato"):
        return {"hay_dato": False, "mensaje": guia.get("mensaje")}
    return {**{k: guia.get(k) for k in _DE_LA_GUIA},
            "acciones": guia["recomendaciones"][0]["pasos"][:herramientas.ACCIONES_EN_MI_ZONA]}


def tarjeta(tipo: str, d: dict) -> dict:
    """Una tarjeta armada con la respuesta de herramientas.mi_zona."""
    sector = d["sector"]
    if tipo in ("nivel", "lluvia"):
        return {"tipo": tipo, **{k: d[k] for k in _DE_LA_SIMULACION if k in d},
                **{k: d[k] for k in ("sector", "nivel_alerta", "numero_de_nivel", "niveles_posibles", "hay_detonante",
                                     "razones", "datos_que_faltan", "cadena", "riesgo", "aviso", "lluvia", "nota",
                                     "generado")}}
    if tipo == "lista":             # las recomendaciones del nivel de hoy
        return {"tipo": "lista", "sector": sector, "que_hacer": _guia(d["que_hacer"])}
    if tipo == "lista_antes":       # lo que se puede preparar con calma, sea cual sea el nivel de hoy
        return {"tipo": "lista", "sector": sector,
                "que_hacer": _guia(herramientas.que_hacer("preparate", d["cadena"]["peligro"]))}
    if tipo == "lista_si_ocurre":   # el texto oficial para cuando el huaico o la inundación ya está ocurriendo
        return {"tipo": "lista", "sector": sector, "si_ocurre": True, "nota": d["nota"],
                "que_hacer": _guia(herramientas.que_hacer("alarma", d["cadena"]["peligro"]))}
    if tipo == "espacio":
        return {"tipo": "espacio", "sector": sector, "espacio_abierto": d["espacio_abierto"]}
    if tipo == "telefonos":
        return {"tipo": "telefonos", "telefonos": d["telefonos"]}
    raise ValueError(f"Tarjeta desconocida: {tipo}")


def _fuentes(tarjetas: list) -> list:
    """Las fuentes de lo que muestran las tarjetas, con la hora de cada dato."""
    datos = []
    for t in tarjetas:
        datos += {"nivel": [t.get("riesgo"), t.get("aviso"), t.get("lluvia")],
                  "lluvia": [t.get("lluvia"), t.get("aviso")],
                  "lista": [t.get("que_hacer")],
                  "espacio": [t.get("espacio_abierto")]}.get(t["tipo"], [])
    return herramientas._fuentes_de(*datos)


def _mapa(tarjetas: list, d: dict) -> dict:
    """Lo que la web puede marcar en el mapa: el sector y, si se habló de espacios abiertos, esos lugares."""
    mapa = {"sector_id": d["sector"]["id"]}
    e = d["espacio_abierto"]
    if any(t["tipo"] == "espacio" for t in tarjetas) and e.get("hay_dato") and e.get("lugar"):
        mapa["puntos"] = [{**lugar, "apto": e["cumple_el_criterio"]} for lugar in [e["lugar"], *e["otros"]]]
    return mapa


def _comun(d: dict) -> dict:
    return {**{k: d[k] for k in _DE_LA_SIMULACION if k in d},
            "encontrado": True, "sin_ia": True, "sector": d["sector"], "nivel_alerta": d["nivel_alerta"],
            "numero_de_nivel": d["numero_de_nivel"], "preguntas": _preguntas_de(d),
            "generado": d["generado"], "aviso_legal": d["aviso_legal"]}


# ------------------------------ preguntas con botón ------------------------------

def _texto(clave: str, simulacion: bool) -> str:
    p = PREGUNTAS[clave]
    return p.get("en_simulacion", p["pregunta"]) if simulacion else p["pregunta"]


def _preguntas_de(d: dict) -> list:
    return [{"clave": clave, "pregunta": _texto(clave, bool(d.get("repeticion")))} for clave in POR_NIVEL[d["nivel_alerta"]]]


def preguntas(ubicacion: str, fecha: str = "", ahora=None) -> dict:
    """Las preguntas con botón para una zona: cambian con su nivel de alerta."""
    d = herramientas.mi_zona(ubicacion, fecha, ahora)
    if not d.get("encontrado") or "nivel_alerta" not in d:
        return {"ok": False, **d}
    return {"ok": True, **_comun(d)}


def responder(clave: str, ubicacion: str, fecha: str = "", ahora=None) -> dict:
    """Responde una pregunta con botón con los datos de la zona. No llama a Gemini."""
    if clave not in PREGUNTAS:
        return {"ok": False, "encontrado": False, "error": "pregunta desconocida",
                "mensaje": f"No conozco la pregunta '{clave}'. Las que hay: {', '.join(PREGUNTAS)}."}
    d = herramientas.mi_zona(ubicacion, fecha, ahora)
    if not d.get("encontrado") or "nivel_alerta" not in d:
        return {"ok": False, **d}
    tarjetas = [tarjeta(tipo, d) for tipo in PREGUNTAS[clave]["tarjetas"]]
    return {"ok": True, **_comun(d), "clave": clave, "pregunta": _texto(clave, bool(fecha)),
            "tarjetas": tarjetas, "fuentes": _fuentes(tarjetas), "mapa": _mapa(tarjetas, d)}


# ------------------------------ pregunta libre (con Gemini, o sin él) ------------------------------

def tarjetas_del_chat(resultados: list, fecha: str = "") -> list:
    """Las tarjetas de una respuesta de Gemini, según las herramientas que consultó.

    resultados: [(nombre de la herramienta, lo que devolvió)], en el orden en que se pidieron.
    """
    tipos, sector, guia_suelta = [], None, None
    for nombre, r in resultados:
        if not isinstance(r, dict):
            continue
        if nombre == "alerta" and r.get("encontrado") and "nivel_alerta" in r:
            sector, tipos = r["riesgo"]["id"], tipos + ["nivel", "lista"]
        elif nombre == "riesgo_sector" and r.get("encontrado") and r.get("nivel") is not None:
            sector, tipos = r["id"], tipos + ["nivel"]
        elif nombre == "punto_seguro" and r.get("encontrado") and r.get("hay_dato"):
            sector, tipos = sector or r["sector"], tipos + ["espacio"]
        elif nombre == "pronostico_lluvia" and r.get("hay_dato") and r.get("sector"):
            sector, tipos = sector or r["sector"], tipos + ["lluvia"]
        elif nombre == "que_hacer" and r.get("hay_dato"):
            guia_suelta = r
    d = herramientas.mi_zona(sector, fecha) if sector else None
    tarjetas = []
    if d and d.get("encontrado") and "nivel_alerta" in d:
        tarjetas = [tarjeta(tipo, d) for tipo in sorted(set(tipos), key=ORDEN.index)]
    if guia_suelta and "lista" not in tipos:   # pidió las recomendaciones de un momento concreto (por ejemplo, "alarma")
        tarjetas.append({"tipo": "lista", "que_hacer": _guia(guia_suelta)})
    return tarjetas


def sector_en(texto: str):
    """El id del sector que nombra un mensaje libre ("Vivo en Pedregal, ¿qué hago?"), o None si no nombra uno solo."""
    b = herramientas.buscar_sector(texto)
    if b["encontrado"] and b["como"] in ("coordenadas", "id del sector", "nombre del sector"):
        return b["sector"]["id"]
    # "en Pedregal", "cerca de Carapongo": una palabra que esté en el nombre de un solo sector
    nombres = {herramientas._normalizar(p["nombre"]): p["id"] for p, _ in herramientas._sectores() if p.get("nombre")}
    hallados = set()
    for palabra in re.findall(r"\b(?:en|de|por)\s+(?:el\s+|la\s+|los\s+|las\s+)?([a-z0-9]{4,})", herramientas._normalizar(texto)):
        con_ella = {i for nombre, i in nombres.items() if re.search(rf"\b{palabra}\b", nombre)}
        if len(con_ella) == 1:
            hallados |= con_ella
    return hallados.pop() if len(hallados) == 1 else None


def _coma(numero) -> str:
    return str(numero).replace(".", ",")


def texto_de(d: dict) -> str:
    """Lo principal de una zona en texto simple (para el bot y para quien use la API sin las tarjetas)."""
    c, lluvia, aviso, sim = d["cadena"], d["lluvia"], d["aviso"], bool(d.get("repeticion"))
    lineas = [SIN_IA.format(sector=d["sector"]["nombre"]),
              f"- Nivel de alerta{' ese día' if sim else ''}: **{d['nivel_alerta']}** (nivel {d['numero_de_nivel']} de "
              f"{len(d['niveles_posibles'])}).",
              f"- Terreno: índice {c['indice']} de 100, riesgo {c['nivel_de_riesgo']} de {c['peligro']}."]
    if lluvia["estado"] in ("sin dato", "sin actualizar"):
        lineas.append(f"- Pronóstico de lluvia: {lluvia['estado']}.")
    else:
        lineas.append(f"- Lluvia prevista: hasta {_coma(lluvia['mm_distrito_maximo'])} mm en {lluvia['horas']} horas en el "
                      f"distrito (umbral: {_coma(lluvia['umbral_mm'])} mm).")
    nombre_aviso = "Aviso de lluvia del SENAMHI" if sim else "Aviso de quebradas del SENAMHI"
    if aviso["estado"] in ("sin dato", "sin actualizar", "sin aviso"):
        lineas.append(f"- {nombre_aviso}: {aviso['estado']}.")
    else:
        nivel = str(aviso["nivel"])
        lineas.append(f"- {nombre_aviso}: {nivel if sim or 'nivel' in nivel.lower() else 'Nivel ' + nivel}"
                      + ("." if aviso["estado"] == "sube la alerta"
                         else f" (no sube la alerta de VIGÍA: cuenta desde el {c['aviso_cuenta_desde']})."))
    if d["datos_que_faltan"]:
        lineas.append(f"- Faltan datos ({', '.join(d['datos_que_faltan'])}): con datos incompletos el nivel no es seguro.")
    guia = d["que_hacer"]
    if guia.get("hay_dato") and guia.get("acciones"):
        lineas.append("Qué hacer ahora (texto oficial de gob.pe):")
        lineas += [f"- {paso}" for paso in guia["acciones"]]
    if d["nivel_alerta"] != "normal":
        lineas.append(d["nota"])
    return "\n".join(lineas)


def con_los_datos(ubicacion: str, fecha: str = "", ahora=None):
    """Lo que se responde a una pregunta libre cuando Gemini no está disponible: los datos de la zona, sin
    redacción. Devuelve None si no se sabe de qué zona se trata."""
    d = herramientas.mi_zona(ubicacion, fecha, ahora) if ubicacion else None
    if not d or not d.get("encontrado") or "nivel_alerta" not in d:
        return None
    tarjetas = [tarjeta(tipo, d) for tipo in ("nivel", "lista", "espacio")]
    return {"sin_ia": True, "sector": d["sector"], "nivel_alerta": d["nivel_alerta"], "texto": texto_de(d),
            "tarjetas": tarjetas, "fuentes": _fuentes(tarjetas), "mapa": _mapa(tarjetas, d)}
