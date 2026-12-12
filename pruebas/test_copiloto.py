"""Pruebas del copiloto: las preguntas con botón (sin Gemini), las tarjetas de cada respuesta y lo que se
responde cuando Gemini no está (app/copiloto.py, GET /api/copiloto y POST /api/chat).

Gemini se simula: ninguna prueba lo llama ni usa internet.
"""
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app import asistente, copiloto, gemini, main
from app import herramientas as h


@pytest.fixture
def cliente(monkeypatch):
    monkeypatch.setattr(main.actualizar, "en_segundo_plano", lambda: False)
    main._pedidos_chat.clear()
    return TestClient(main.app)


@pytest.fixture
def falso_gemini(monkeypatch):
    """Gemini simulado: 'guion' es la lista de respuestas (pedidos de herramientas, un texto o un error)."""
    guion, pedidos = [], []

    def generar(contents, config=None):
        pedidos.append((list(contents), config))
        paso = guion.pop(0)
        if isinstance(paso, Exception):
            raise paso
        if isinstance(paso, str):
            return SimpleNamespace(function_calls=None, text=paso), "modelo-de-prueba"
        contenido = asistente.types.Content(role="model", parts=[asistente.types.Part(text="(pide herramientas)")])
        return SimpleNamespace(function_calls=paso, text=None, candidates=[SimpleNamespace(content=contenido)]), "modelo-de-prueba"

    monkeypatch.setattr(asistente, "generar", generar)
    return guion, pedidos


def pide(nombre, **args):
    return SimpleNamespace(name=nombre, args=args, id=f"id-{nombre}")


def pregunta(texto):
    return [{"rol": "usuario", "texto": texto}]


def sin_gemini(monkeypatch):
    monkeypatch.setattr(asistente, "generar", lambda *a, **k: pytest.fail("una pregunta con botón no debe llamar a Gemini"))
    monkeypatch.setattr(gemini, "generar", lambda *a, **k: pytest.fail("una pregunta con botón no debe llamar a Gemini"))


def oficial(peligro: str, momento: str) -> list:
    return h._leer("que_hacer.json")[peligro][momento]


# ------------------------------ preguntas con botón ------------------------------

def test_las_preguntas_cambian_con_el_nivel_de_la_zona(datos, monkeypatch):
    sin_gemini(monkeypatch)
    r = copiloto.preguntas("S030")
    assert r["ok"] and r["sin_ia"] and r["nivel_alerta"] == "normal" and r["sector"]["nombre"] == "Pedregal Alto"
    assert [p["clave"] for p in r["preguntas"]] == ["estado", "preparar", "espacio", "lluvia"]
    datos["pronostico.json"]["distrito"]["maximo_mm"] = 22.0
    r = copiloto.preguntas("S030")
    assert r["nivel_alerta"] == "alerta alta"
    assert [p["clave"] for p in r["preguntas"]] == ["porque", "ahora", "espacio", "senales"]
    assert 3 <= len(r["preguntas"]) <= 4 and all(p["pregunta"].startswith("¿") for p in r["preguntas"])


def test_cada_nivel_tiene_sus_preguntas_y_cada_pregunta_sus_tarjetas():
    assert set(copiloto.POR_NIVEL) == set(h.NIVELES_ALERTA)
    for claves in copiloto.POR_NIVEL.values():
        assert 3 <= len(claves) <= 4 and set(claves) <= set(copiloto.PREGUNTAS)
    for clave in copiloto.PREGUNTAS:
        r = copiloto.responder(clave, "S030")
        assert r["ok"] and r["sin_ia"] and r["clave"] == clave and r["tarjetas"], clave
        assert r["mapa"]["sector_id"] == "S030" and r["aviso_legal"] == h.AVISO_LEGAL


def test_como_esta_mi_zona_responde_con_la_tarjeta_del_nivel(datos, monkeypatch):
    sin_gemini(monkeypatch)
    r = copiloto.responder("estado", "Pedregal Alto")
    (t,) = r["tarjetas"]
    assert t["tipo"] == "nivel" and t["nivel_alerta"] == "normal" and t["numero_de_nivel"] == 1
    assert t["cadena"]["indice"] == 86 and t["lluvia"]["mm_distrito_maximo"] == 2.0 and t["aviso"]["estado"] == "sin aviso"
    # Las fuentes de lo que muestra la tarjeta: el modelo, el aviso del SENAMHI y el pronóstico, con su hora
    nombres = " | ".join(f["fuente"] for f in r["fuentes"])
    assert "SageMaker" in nombres and "SENAMHI" in nombres and "GFS" in nombres


def test_que_hago_ahora_son_las_recomendaciones_oficiales_del_nivel(datos, monkeypatch):
    sin_gemini(monkeypatch)
    datos["pronostico.json"]["distrito"]["maximo_mm"] = 22.0
    r = copiloto.responder("ahora", "S030")
    (t,) = r["tarjetas"]
    assert r["nivel_alerta"] == "alerta alta" and t["tipo"] == "lista"
    assert t["que_hacer"]["acciones"] == oficial("huaico", "alerta")[:3]
    assert [f["fuente"] for f in r["fuentes"]] == [h._leer("que_hacer.json")["huaico"]["fuente"]]
    # "Qué preparo" da siempre el texto de antes de la emergencia, aunque el nivel de hoy sea otro
    (t,) = copiloto.responder("preparar", "S030")["tarjetas"]
    assert t["que_hacer"]["acciones"] == oficial("huaico", "preparate")[:3]


def test_si_ya_esta_ocurriendo_da_el_texto_oficial_y_los_telefonos(datos):
    r = copiloto.responder("senales", "S030")
    lista, telefonos = r["tarjetas"]
    assert lista["tipo"] == "lista" and lista["si_ocurre"] and lista["nota"] == h.NOTA_SIN_ALARMAS
    assert lista["que_hacer"]["recomendaciones"][0]["pasos"] == oficial("huaico", "alarma")
    assert telefonos["tipo"] == "telefonos" and {x["numero"] for x in telefonos["telefonos"]} >= {"115", "116", "105"}
    # En un sector de inundación, el texto es el de inundaciones
    inundable = next(p["id"] for p, _ in h._sectores() if p.get("peligro_principal") == "inundación")
    (lista, _) = copiloto.responder("senales", inundable)["tarjetas"]
    assert lista["que_hacer"]["recomendaciones"][0]["pasos"] == oficial("inundación", "alarma")


def test_el_espacio_abierto_trae_su_aclaracion_y_los_puntos_para_el_mapa():
    r = copiloto.responder("espacio", "S030")
    (t,) = r["tarjetas"]
    e = t["espacio_abierto"]
    assert t["tipo"] == "espacio" and e["hay_dato"] and "No son puntos de evacuación oficiales" in e["advertencia"]
    assert r["mapa"]["puntos"] and all(p["apto"] == e["cumple_el_criterio"] for p in r["mapa"]["puntos"])
    if not e["cumple_el_criterio"]:      # en Chosica centro no hay espacios de riesgo bajo: se dice
        assert "No hay ningún espacio abierto con riesgo bajo" in e["mensaje"]


def test_en_la_simulacion_las_preguntas_hablan_de_ese_dia():
    r = copiloto.responder("ahora", "S030", "2023-03-13")
    assert r["repeticion"] and r["fecha_simulada"] == "2023-03-13" and r["nivel_alerta"] == "alerta alta"
    assert r["pregunta"] == "¿Qué había que hacer ese día?"
    assert "¿Cómo estaba mi zona ese día?" == copiloto._texto("estado", True)
    (t,) = copiloto.responder("lluvia", "S030", "2023-03-13")["tarjetas"]
    assert t["tipo"] == "lluvia" and t["repeticion"] and t["lluvia"]["supera_umbral"]


def test_pregunta_o_lugar_desconocidos():
    r = copiloto.responder("nada", "S030")
    assert r["ok"] is False and "No conozco la pregunta" in r["mensaje"]
    r = copiloto.responder("ahora", "Narnia")
    assert r["ok"] is False and r["encontrado"] is False
    assert copiloto.preguntas("Narnia")["ok"] is False


def test_las_respuestas_con_boton_no_escriben_evacua_ni_porcentajes():
    for clave in copiloto.PREGUNTAS:
        r = copiloto.responder(clave, "S030", "2023-03-13")
        # Solo se mira lo que escribe VIGÍA: el texto oficial de gob.pe se copia tal cual
        propio = [r["pregunta"], *(p["pregunta"] for p in r["preguntas"]), *(t.get("nota") or "" for t in r["tarjetas"])]
        assert "evac" not in " ".join(propio).lower() and "%" not in " ".join(propio)


# ------------------------------ GET /api/copiloto ------------------------------

def test_api_copiloto(cliente, monkeypatch):
    sin_gemini(monkeypatch)
    r = cliente.get("/api/copiloto", params={"sector_id": "S030"}).json()
    assert r["ok"] and len(r["preguntas"]) == 4 and "tarjetas" not in r
    r = cliente.get("/api/copiloto", params={"sector_id": "S030", "pregunta": "estado"}).json()
    assert r["ok"] and r["tarjetas"][0]["tipo"] == "nivel"
    r = cliente.get("/api/copiloto", params={"sector_id": "S030", "pregunta": "ahora", "fecha": "2023-03-13"}).json()
    assert r["repeticion"] and r["nivel_alerta"] == "alerta alta"
    assert cliente.get("/api/copiloto", params={"sector_id": "S030", "pregunta": "otra"}).status_code == 400
    assert cliente.get("/api/copiloto", params={"sector_id": "S030", "modo": "otro"}).status_code == 400
    assert cliente.get("/api/copiloto").status_code == 422
    assert cliente.get("/api/copiloto", params={"sector_id": "Narnia", "pregunta": "ahora"}).json()["ok"] is False


def test_las_preguntas_con_boton_no_tienen_limite_por_minuto(cliente):
    for _ in range(main.CHAT_MAX_POR_MINUTO + 5):
        assert cliente.get("/api/copiloto", params={"sector_id": "S030", "pregunta": "ahora"}).status_code == 200


# ------------------------------ pregunta libre: tarjetas ------------------------------

def test_la_respuesta_de_gemini_trae_tarjetas_con_lo_que_consulto(falso_gemini):
    guion, _ = falso_gemini
    guion += [[pide("alerta", ubicacion="Pedregal"), pide("punto_seguro", ubicacion="Pedregal")], "Respuesta final."]
    r = asistente.responder(pregunta("Vivo en Pedregal, ¿qué hago esta noche?"))
    assert r["ok"] and r["sin_ia"] is False and r["texto"] == "Respuesta final."
    assert [t["tipo"] for t in r["tarjetas"]] == ["nivel", "lista", "espacio"]
    nivel, lista, espacio = r["tarjetas"]
    assert nivel["sector"]["id"] == "S030" and nivel["nivel_alerta"] == h.alerta("S030")["nivel_alerta"]
    assert lista["que_hacer"]["acciones"] and espacio["espacio_abierto"]["hay_dato"]


def test_sin_herramientas_no_hay_tarjetas(falso_gemini):
    guion, _ = falso_gemini
    guion.append("Solo respondo sobre huaicos e inundaciones en Lurigancho-Chosica.")
    assert asistente.responder(pregunta("¿Quién ganó el partido?"))["tarjetas"] == []


def test_si_solo_pidio_las_recomendaciones_la_lista_es_la_de_ese_momento(falso_gemini):
    guion, _ = falso_gemini
    guion += [[pide("que_hacer", nivel="alarma", peligro="huaico")], "Aléjate del cauce hacia una zona alta ahora."]
    (t,) = asistente.responder(pregunta("¡Está bajando el huaico!"))["tarjetas"]
    assert t["tipo"] == "lista" and t["que_hacer"]["acciones"] == oficial("huaico", "alarma")[:3]


def test_las_tarjetas_del_chat_usan_la_fecha_de_la_simulacion(falso_gemini):
    guion, _ = falso_gemini
    guion += [[pide("alerta", ubicacion="Pedregal")], "SIMULACIÓN · 13 mar 2023: nivel de alerta: alerta alta."]
    nivel = asistente.responder(pregunta("Vivo en Pedregal"), "2023-03-13")["tarjetas"][0]
    assert nivel["repeticion"] and nivel["nivel_alerta"] == "alerta alta"


# ------------------------------ pregunta libre: la zona elegida ------------------------------

def test_la_zona_elegida_se_le_dice_al_modelo(falso_gemini):
    guion, pedidos = falso_gemini
    guion += ["Hola.", "Hola.", "Hola."]
    asistente.responder(pregunta("¿Qué hago esta noche?"), zona="S030")
    assert "«Pedregal Alto»" in pedidos[-1][1].system_instruction and "ZONA ELEGIDA" in pedidos[-1][1].system_instruction
    asistente.responder(pregunta("¿Qué hago esta noche?"))
    assert "ZONA ELEGIDA" not in pedidos[-1][1].system_instruction
    asistente.responder(pregunta("¿Qué hago esta noche?"), zona="un lugar que no existe")     # no se pasa cualquier texto
    assert "ZONA ELEGIDA" not in pedidos[-1][1].system_instruction and "no existe" not in pedidos[-1][1].system_instruction


def test_api_chat_pasa_la_zona_elegida(cliente, monkeypatch):
    recibido = {}

    def responder(mensajes, fecha="", zona=""):
        recibido.update(fecha=fecha, zona=zona)
        return {"ok": True, "texto": "Hola.", "tarjetas": []}

    monkeypatch.setattr(main.asistente, "responder", responder)
    cuerpo = {"mensajes": pregunta("¿Qué hago?"), "sector_id": "S030", "fecha": "2023-03-13"}
    assert cliente.post("/api/chat", json=cuerpo).json()["ok"]
    assert recibido == {"fecha": "2023-03-13", "zona": "S030"}
    assert cliente.post("/api/chat", json={"mensajes": pregunta("¿Qué hago?")}).status_code == 200 and recibido["zona"] == ""
    assert cliente.post("/api/chat", json={**cuerpo, "sector_id": "x" * 81}).status_code == 422


# ------------------------------ si Gemini no está ------------------------------

@pytest.mark.parametrize("texto, sector", [
    ("Vivo en Pedregal, ¿qué hago?", "S030"),
    ("vivo en pedregal alto", "S030"),
    ("estoy cerca de Carapongo", "S009"),
    ("¿Hay aviso del SENAMHI hoy?", None),
    ("¿Se va a desbordar el Rímac?", None),
    ("riesgo de huaico en la zona", None),
    ("¿Qué pasa en Huachipa?", None),          # hay varios sectores con ese nombre
])
def test_sector_que_nombra_un_mensaje(texto, sector):
    assert copiloto.sector_en(texto) == sector


def test_si_gemini_falla_y_se_sabe_la_zona_responde_con_los_datos_y_lo_dice(falso_gemini, datos):
    guion, _ = falso_gemini
    guion.append(gemini.GeminiNoDisponible("Gemini no respondió (m: 429)"))
    r = asistente.responder(pregunta("¿Qué hago esta noche?"), zona="S030")
    assert r["ok"] and r["sin_ia"] is True and r["modelo"] is None and "no respondió" in r["error"]
    assert r["texto"].startswith("El asistente de IA no está disponible en este momento.")
    assert "Pedregal Alto" in r["texto"] and "**normal**" in r["texto"] and "índice 86 de 100" in r["texto"]
    assert "hasta 2,0 mm" in r["texto"]                                   # decimales con coma
    assert all(paso in r["texto"] for paso in oficial("huaico", "preparate")[:3])
    assert [t["tipo"] for t in r["tarjetas"]] == ["nivel", "lista", "espacio"]
    assert r["mapa"]["sector_id"] == "S030" and len(r["fuentes"]) >= 4 and r["aviso_legal"] == h.AVISO_LEGAL
    assert "(hora de Lima)" in " ".join(str(f["hora_dato"]) for f in r["fuentes"])
    assert "evac" not in r["texto"].lower() and "%" not in r["texto"]


def test_la_zona_que_nombra_la_pregunta_gana_a_la_elegida(falso_gemini):
    guion, _ = falso_gemini
    guion.append(gemini.GeminiNoDisponible("Gemini no respondió (m: 503)"))
    r = asistente.responder(pregunta("¿Cómo está Carapongo?"), zona="S030")
    assert r["ok"] and r["sin_ia"] and r["sector"]["nombre"] == "Carapongo" and r["mapa"]["sector_id"] == "S009"


def test_si_gemini_falla_y_no_se_sabe_la_zona_quedan_los_telefonos(falso_gemini):
    guion, _ = falso_gemini
    guion.append(gemini.GeminiNoDisponible("Gemini no respondió (m: 503)"))
    r = asistente.responder(pregunta("¿Hay aviso del SENAMHI hoy?"))
    assert r["ok"] is False and r["texto"] == asistente.SIN_GEMINI and r["tarjetas"] == [] and "115" in r["texto"]


def test_una_respuesta_vacia_de_gemini_tambien_se_cubre_con_los_datos(falso_gemini):
    guion, _ = falso_gemini
    guion.append("")
    r = asistente.responder(pregunta("hola"), zona="Pedregal Alto")
    assert r["ok"] and r["sin_ia"] and "vacía" in r["error"]


def test_sin_gemini_en_la_simulacion_se_responde_con_ese_dia(falso_gemini):
    guion, _ = falso_gemini
    guion.append(gemini.GeminiNoDisponible("Gemini no respondió (m: 429)"))
    r = asistente.responder(pregunta("Vivo en Pedregal"), "2023-03-13")
    assert r["ok"] and r["sin_ia"] and r["repeticion"] and "Nivel de alerta ese día: **alerta alta**" in r["texto"]
    assert "Aviso de lluvia del SENAMHI: rojo." in r["texto"] and h.NOTA_SIN_ALARMAS in r["texto"]


def test_el_texto_sin_ia_dice_cuando_faltan_datos_o_el_aviso_no_cuenta(datos):
    datos["senamhi/aviso_hoy.json"].update({"vigente": True, "cubre_lurigancho": True, "nivel": "Nivel 2"})
    texto = copiloto.con_los_datos("S030")["texto"]
    assert "Aviso de quebradas del SENAMHI: Nivel 2 (no sube la alerta de VIGÍA: cuenta desde el Nivel 3)." in texto
    datos["senamhi/aviso_hoy.json"]["fecha_consulta"] = "2026-01-01T13:00-05:00"
    texto = copiloto.con_los_datos("S030")["texto"]
    assert "sin actualizar" in texto and "con datos incompletos el nivel no es seguro" in texto
    assert copiloto.con_los_datos("") is None and copiloto.con_los_datos("Narnia") is None
