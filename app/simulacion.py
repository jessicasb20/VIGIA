"""Simulación guiada "Revive el ciclón Yaku" (marzo de 2023): los datos de sus cinco momentos.

    1. Lluvia prevista        el primer día guardado en que el pronóstico pasa el umbral
    2. Aviso del SENAMHI      el primer día con el aviso más alto del periodo (rojo)
    3. Un vecino envía una foto      RECREADO: desde la parte alta de la quebrada Pedregal
    4. El aviso llega aguas abajo    por dónde sigue el cauce y el mensaje que habría llegado
    5. Qué habría cambiado    el balance: qué días habría estado subida la alerta y cuál no

La lluvia (GFS) y los avisos (SENAMHI) son los de verdad de esos días (app/herramientas.py, modo Repetición).
El reporte del vecino es RECREADO: no hay una foto ni una persona; se aplican las reglas de "la quebrada avisa"
(app/avisos.py) a un reporte de ejemplo y el mensaje es el que arma avisos.texto_aviso, letra por letra.

Solo lee: no escribe en la base, no envía nada por Telegram y no llama a Gemini. Lo usa web/yaku.js.
"""
from datetime import date

from fastapi import APIRouter

from app import avisos
from app import herramientas as h

router = APIRouter()

PUNTO_DEL_REPORTE = (-11.9221, -76.7023)       # parte alta de la quebrada Pedregal (cae en el sector San Antonio)
ZONA_POR_DEFECTO = "S030"                      # Pedregal Alto: aguas abajo de ese punto
FOTO_RECREADA = {"tipo": "huaico", "gravedad": "alta"}   # lo que habría dicho la IA de la foto (no hay foto)


def _dias_entre(desde: str, hasta: str) -> int:
    return (date.fromisoformat(hasta) - date.fromisoformat(desde)).days


def _tramo(fechas: list) -> dict:
    """[fechas] -> {"desde", "hasta", "cuantos", "seguidos"} (seguidos: no falta ningún día en medio)."""
    if not fechas:
        return {"desde": None, "hasta": None, "cuantos": 0, "seguidos": False}
    return {"desde": fechas[0], "hasta": fechas[-1], "cuantos": len(fechas),
            "seguidos": _dias_entre(fechas[0], fechas[-1]) == len(fechas) - 1}


def _nivel_de_la_zona(zona_id: str, fecha: str) -> dict:
    """El nivel de alerta que VIGÍA habría dado ese día a la zona, con la lluvia y el aviso de ese día."""
    a = h.alerta(zona_id, fecha)
    return {"nivel_alerta": a["nivel_alerta"], "numero_de_nivel": h.NIVELES_ALERTA.index(a["nivel_alerta"]) + 1,
            "mm_sector": a["lluvia"].get("mm_sector"), "cubre_hasta_utc": a["lluvia"].get("cubre_hasta_utc")}


def yaku(sector_id: str = "") -> dict:
    """Los cinco momentos de la simulación guiada, para la zona elegida (o Pedregal Alto si no hay ninguna)."""
    rep = h.repeticion()
    avisos_2023 = h._leer("senamhi/avisos_marzo_2023.json")
    if not rep.get("hay_dato") or not avisos_2023:
        return {"hay_dato": False, "mensaje": rep.get("mensaje") or "Faltan los datos de marzo de 2023."}
    dias = rep["dias"]
    por_fecha = {d["fecha"]: d for d in dias}

    # ----- La zona: la elegida en la app si existe y tiene índice; si no, Pedregal Alto -----
    zona = h.riesgo_sector(sector_id) if str(sector_id or "").strip() else {}
    elegida = bool(zona.get("encontrado") and zona.get("nivel"))
    if not elegida:
        zona = h.riesgo_sector(ZONA_POR_DEFECTO)
    nivel_con_detonante = h.NIVEL_ALERTA_POR_RIESGO[zona["nivel"]]
    for d in dias:              # la misma regla de herramientas.alerta: sin detonante, "normal"; con él, según el terreno
        d["nivel_alerta"] = nivel_con_detonante if d["hay_detonante"] else "normal"

    # ----- Los días de la historia salen de los datos, no están escritos a mano -----
    con_huaicos = [d["fecha"] for d in dias if d["hubo_huaicos"]]
    con_detonante = [d["fecha"] for d in dias if d["hay_detonante"]]
    no_anticipados = [d for d in dias if d["hubo_huaicos"] and not d["hay_detonante"]]
    dia_lluvia = next((d["fecha"] for d in dias if d["detonante_por_lluvia"]), dias[0]["fecha"])
    nivel_maximo = max(a["nivel"] for a in avisos_2023["dias"] if a["fecha"] in por_fecha)
    aviso_alto = next(a for a in avisos_2023["dias"] if a["fecha"] in por_fecha and a["nivel"] == nivel_maximo)
    dia_aviso = aviso_alto["fecha"]
    dia_reporte = h.REPETICION_FECHA_INICIAL if h.REPETICION_FECHA_INICIAL in por_fecha else dia_aviso
    dia_balance = no_anticipados[0]["fecha"] if no_anticipados else (con_huaicos or [dias[-1]["fecha"]])[-1]

    # ----- 1. Lluvia prevista -----
    lluvia = {"fecha": dia_lluvia, **{k: por_fecha[dia_lluvia][k] for k in
              ("mm_distrito_maximo", "aviso_senamhi", "detonante_por_aviso", "detonante_por_lluvia")},
              **_nivel_de_la_zona(zona["id"], dia_lluvia),
              "es_el_primer_dia_guardado": dia_lluvia == dias[0]["fecha"],
              "primer_dia_con_huaicos": con_huaicos[0] if con_huaicos else None,
              "dias_antes_de_los_huaicos": _dias_entre(dia_lluvia, con_huaicos[0]) if con_huaicos else None}

    # ----- 2. Aviso del SENAMHI (el meteorológico de lluvia: del de quebradas no hay archivo de 2023) -----
    del_dia = h.aviso_vigente(fecha=dia_aviso)
    emitido = next((a.get("emitido") for a in aviso_alto.get("avisos", []) if a.get("nivel") == nivel_maximo), None)
    recomendado = h.que_hacer(nivel_con_detonante, zona.get("peligro_principal") or "huaico")
    aviso = {"fecha": dia_aviso, "color": del_dia["nivel"], "inicio": del_dia.get("inicio"), "fin": del_dia.get("fin"),
             "numero_de_aviso": del_dia.get("numero_de_aviso"), "emitido": emitido,
             "mm_distrito_maximo": por_fecha[dia_aviso]["mm_distrito_maximo"],
             "detonante_por_lluvia": por_fecha[dia_aviso]["detonante_por_lluvia"],
             **_nivel_de_la_zona(zona["id"], dia_aviso),
             "url": del_dia.get("url"),
             # Las primeras recomendaciones oficiales que "Mi zona" habría mostrado con ese nivel (texto de gob.pe)
             "acciones": (recomendado.get("recomendaciones") or [{}])[0].get("pasos", [])[:h.ACCIONES_EN_MI_ZONA],
             "momento": (recomendado.get("recomendaciones") or [{}])[0].get("momento"),
             "que_hacer_fuente": recomendado.get("fuente"), "que_hacer_url": recomendado.get("url")}

    # ----- 3 y 4. El reporte recreado y a quién le habría llegado el aviso (reglas de app/avisos.py) -----
    lat, lon = PUNTO_DEL_REPORTE
    abajo = h.aguas_abajo(f"{lat}, {lon}", con_recorrido=True)
    foto, aguas_abajo = {"fecha": dia_reporte, "recreado": True, "hay_dato": False}, {"fecha": dia_reporte, "hay_dato": False}
    if abajo.get("encontrado") and abajo["sectores_aguas_abajo"]:
        sectores, quebrada = abajo["sectores_aguas_abajo"], abajo["quebrada"]["nombre"]
        # Un reporte con gravedad media o alta junto a un cauce confirmado avisa; con aviso del SENAMHI que cuente
        # ese día (naranja o rojo), el nivel es "alerta comunitaria" (avisos.procesar_reporte)
        con_aviso = h.aviso_vigente(fecha=dia_reporte).get("sube_la_alerta") is True
        nivel = avisos.ALERTA_COMUNITARIA if con_aviso else avisos.AVISO_VECINO
        motivo = "un reporte con aviso del SENAMHI vigente" if con_aviso else "un reporte con gravedad media o alta"
        foto = {"fecha": dia_reporte, "recreado": True, "hay_dato": True, "punto": abajo["punto"], "quebrada": quebrada,
                "respaldo_del_cauce": abajo["quebrada"].get("respaldo", []), "foto": dict(FOTO_RECREADA),
                "aviso_senamhi": por_fecha[dia_reporte]["aviso_senamhi"], "con_aviso_senamhi": con_aviso,
                "nivel_del_aviso": nivel, "motivo": motivo,
                "reglas": {"gravedades_que_avisan": list(avisos.GRAVEDADES_QUE_AVISAN),
                           "distancia_maxima_al_cauce_m": h.MAX_DIST_REPORTE_M,
                           "minutos_segundo_reporte": avisos.MINUTOS_SEGUNDO_REPORTE}}
        # El mensaje que se muestra es el de la zona de la persona si está aguas abajo en esa quebrada;
        # si no, el de Pedregal Alto
        destino = (next((s for s in sectores if s["id"] == zona["id"]), None)
                   or next((s for s in sectores if s["id"] == ZONA_POR_DEFECTO), None) or sectores[-1])
        del_punto = h._sector_de_punto(lon, lat)
        aguas_abajo = {
            "fecha": dia_reporte, "hay_dato": True, "recreado": True, "quebrada": quebrada,
            "largo_del_recorrido_km": abajo["largo_del_recorrido_km"],
            "sectores": [{"id": s["id"], "nombre": s["nombre"], "km_por_el_cauce": s["km_por_el_cauce"],
                          "es_la_zona": s["id"] == zona["id"], "recibe_el_mensaje": s["id"] == destino["id"]}
                         for s in sectores],
            "desemboca_en": (abajo.get("desemboca_en") or {}).get("nombre"),
            "destino": {"id": destino["id"], "nombre": destino["nombre"]},
            "la_zona_esta_aguas_abajo": any(s["id"] == zona["id"] for s in sectores),
            "nivel_del_aviso": nivel,
            "mensaje": avisos.texto_aviso(nivel, FOTO_RECREADA["tipo"], quebrada, destino["id"], destino["nombre"],
                                          bool(del_punto and del_punto["id"] == destino["id"]), 1, con_aviso, dia_reporte),
            "punto": {"lat": lat, "lon": lon}, "recorrido": abajo.get("recorrido"),
            # Lo que necesita el mapa para pintar el recorrido con pintarRecorrido (web/index.html)
            "para_el_mapa": {"encontrado": True, "recorrido": abajo.get("recorrido"),
                             "sectores_aguas_abajo": [{"id": s["id"], "nombre": s["nombre"]} for s in sectores],
                             "largo_del_recorrido_km": abajo["largo_del_recorrido_km"],
                             "desemboca_en": abajo.get("desemboca_en")},
        }

    # ----- 5. Qué habría cambiado: el balance, con lo que VIGÍA no habría anticipado -----
    balance = {"fecha": dia_balance, **_nivel_de_la_zona(zona["id"], dia_balance),
               "aviso_senamhi": por_fecha[dia_balance]["aviso_senamhi"],
               "mm_distrito_maximo": por_fecha[dia_balance]["mm_distrito_maximo"],
               "dias_guardados": _tramo([d["fecha"] for d in dias]),
               "dias_con_detonante": _tramo(con_detonante), "dias_con_huaicos": _tramo(con_huaicos),
               "huaicos_con_detonante": sum(1 for f in con_huaicos if por_fecha[f]["hay_detonante"]),
               "no_anticipados": [{k: d[k] for k in ("fecha", "aviso_senamhi", "mm_distrito_maximo")} for d in no_anticipados]}

    return {
        "hay_dato": True, "modo": "repeticion_2023",
        "zona": {"id": zona["id"], "nombre": zona["sector"], "elegida": elegida, "indice": zona["indice"],
                 "nivel_de_riesgo": zona["nivel"], "peligro": zona.get("peligro_principal") or "huaico"},
        "umbral_mm": h.UMBRAL_LLUVIA_MM, "aviso_cuenta_desde": "naranja", "niveles_posibles": h.NIVELES_ALERTA,
        "dias": dias,
        "momentos": {"lluvia": lluvia, "aviso": aviso, "foto": foto, "aguas_abajo": aguas_abajo, "balance": balance},
        "reales": rep["fuente"], "limites": rep["limites"], "aviso_legal": h.AVISO_LEGAL,
    }


@router.get("/api/simulacion/yaku")
def simulacion_yaku(sector_id: str = ""):
    """Los cinco momentos de "Revive el ciclón Yaku" para un sector (sin sector: Pedregal Alto). Solo lectura."""
    return yaku(sector_id)
