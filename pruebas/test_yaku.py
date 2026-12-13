"""Pruebas de la simulación guiada "Revive el ciclón Yaku": los datos de sus cinco momentos (app/simulacion.py)
y lo que se puede comprobar de la guía leyendo web/yaku.js. No usan internet, Gemini ni Telegram.

Lo que cuidan: que los días salgan de los datos de marzo de 2023, que el 18 de marzo (huaicos sin detonante) no
se esconda, que el mensaje sea letra por letra el de "la quebrada avisa", que la simulación solo lea y que
ningún texto de la guía se quede sin inglés ni rompa las reglas del proyecto.
"""
import json
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import avisos, db, gemini, main, simulacion, telegram
from app import herramientas as h

WEB = Path(__file__).resolve().parent.parent / "web"
CADENA = r'"((?:[^"\\]|\\.)*)"'
YAKU_JS = (WEB / "yaku.js").read_text(encoding="utf-8")
FOTO = {"ok": True, **simulacion.FOTO_RECREADA, "confianza": 0.9, "parece_captura": False,
        "descripcion": "", "modelo": "modelo-de-prueba"}


@pytest.fixture
def cliente(monkeypatch):
    monkeypatch.setattr(main.actualizar, "en_segundo_plano", lambda: False)
    return TestClient(main.app)


# ------------------------------ los cinco momentos ------------------------------

def test_los_cinco_momentos_salen_de_los_datos_de_marzo_de_2023():
    s = simulacion.yaku("")
    assert s["hay_dato"] is True and list(s["momentos"]) == ["lluvia", "aviso", "foto", "aguas_abajo", "balance"]
    fechas = {clave: m["fecha"] for clave, m in s["momentos"].items()}
    assert fechas == {"lluvia": "2023-03-08", "aviso": "2023-03-12", "foto": "2023-03-13",
                      "aguas_abajo": "2023-03-13", "balance": "2023-03-18"}
    assert len(s["dias"]) == 14 and {d["fecha"] for d in s["dias"]} >= set(fechas.values())
    # Sin zona elegida, el ejemplo es Pedregal Alto (aguas abajo del reporte recreado)
    assert s["zona"] == {"id": "S030", "nombre": "Pedregal Alto", "elegida": False, "indice": s["zona"]["indice"],
                         "nivel_de_riesgo": "alto", "peligro": "huaico"}
    assert 0 <= s["zona"]["indice"] <= 100


def test_la_lluvia_prevista_pasa_el_umbral_dias_antes_de_los_huaicos():
    s = simulacion.yaku("")
    m = s["momentos"]["lluvia"]
    assert m["detonante_por_lluvia"] is True and m["mm_distrito_maximo"] >= s["umbral_mm"] == h.UMBRAL_LLUVIA_MM
    assert m["aviso_senamhi"] == "amarillo" and m["detonante_por_aviso"] is False       # el amarillo no cuenta
    assert m["primer_dia_con_huaicos"] == "2023-03-12" and m["dias_antes_de_los_huaicos"] == 4
    assert m["es_el_primer_dia_guardado"] is True                                       # y se dice: no sabemos qué había antes
    assert m["nivel_alerta"] == "alerta alta" and m["numero_de_nivel"] == 4


def test_el_aviso_es_el_meteorologico_de_lluvia_y_trae_las_recomendaciones_oficiales():
    m = simulacion.yaku("")["momentos"]["aviso"]
    assert m["color"] == "rojo" and m["numero_de_aviso"] == 46 and m["emitido"] == "2023-03-10"
    assert m["inicio"].startswith("2023-03-12") and m["fin"].startswith("2023-03-14")
    oficiales = h.que_hacer("alerta alta", "huaico")
    assert m["acciones"] == oficiales["recomendaciones"][0]["pasos"][:h.ACCIONES_EN_MI_ZONA] and len(m["acciones"]) == 3
    assert m["que_hacer_url"].startswith("https://www.gob.pe/")


def test_el_18_de_marzo_no_se_esconde():
    """Ese día hubo huaicos en el distrito sin aviso y con 12 mm previstos: VIGÍA no lo habría anticipado."""
    s = simulacion.yaku("")
    b = s["momentos"]["balance"]
    assert b["fecha"] == "2023-03-18" and b["nivel_alerta"] == "normal"
    assert b["no_anticipados"] == [{"fecha": "2023-03-18", "aviso_senamhi": "sin aviso (blanco)", "mm_distrito_maximo": 12.0}]
    assert b["dias_con_detonante"] == {"desde": "2023-03-08", "hasta": "2023-03-17", "cuantos": 10, "seguidos": True}
    assert b["dias_con_huaicos"] == {"desde": "2023-03-12", "hasta": "2023-03-18", "cuantos": 7, "seguidos": True}
    assert b["huaicos_con_detonante"] == 6
    el_18 = next(d for d in s["dias"] if d["fecha"] == "2023-03-18")
    assert el_18["hubo_huaicos"] is True and el_18["hay_detonante"] is False and el_18["nivel_alerta"] == "normal"
    # La guía lo dice con todas sus letras, en los dos idiomas
    assert "VIGÍA no lo habría anticipado." in YAKU_JS and "VIGÍA would not have anticipated it." in YAKU_JS


@pytest.mark.parametrize("zona", ["S030", "S009", "S040"])
def test_el_nivel_de_cada_dia_es_el_que_da_la_alerta(zona):
    """La línea de tiempo usa la misma regla que herramientas.alerta, día por día."""
    s = simulacion.yaku(zona)
    assert s["zona"]["id"] == zona and s["zona"]["elegida"] is True
    for d in s["dias"]:
        assert d["nivel_alerta"] == h.alerta(zona, d["fecha"])["nivel_alerta"], d["fecha"]
    for clave in ("lluvia", "aviso", "balance"):
        m = s["momentos"][clave]
        assert m["nivel_alerta"] == h.alerta(zona, m["fecha"])["nivel_alerta"]
        assert m["numero_de_nivel"] == h.NIVELES_ALERTA.index(m["nivel_alerta"]) + 1


# ------------------------------ el reporte recreado y su mensaje ------------------------------

@pytest.mark.parametrize("zona, destino", [("", "S030"), ("S018", "S018"), ("S009", "S030")])
def test_el_mensaje_es_el_que_enviaria_la_quebrada_avisa(zona, destino):
    """Se hace el mismo reporte de verdad (en una base de prueba) y se compara con lo que muestra la guía."""
    s = simulacion.yaku(zona)
    m3, m4 = s["momentos"]["foto"], s["momentos"]["aguas_abajo"]
    assert m3["recreado"] is True and m4["recreado"] is True and m4["destino"]["id"] == destino
    db.suscribir(201, m4["destino"]["id"], m4["destino"]["nombre"])
    db.poner_fecha_simulada(201, m4["fecha"])
    r = avisos.procesar_reporte(101, *simulacion.PUNTO_DEL_REPORTE, FOTO, m4["fecha"])
    assert r["nivel"] == m3["nivel_del_aviso"] == m4["nivel_del_aviso"] == avisos.ALERTA_COMUNITARIA
    assert [a["texto"] for a in r["avisos"]] == [m4["mensaje"]]
    assert r["quebrada"] == m3["quebrada"] == m4["quebrada"] == "Quebrada Pedregal"
    assert db.alertas_recientes(fecha=m4["fecha"])[0]["motivo"] == m3["motivo"]
    assert m4["mensaje"].startswith("SIMULACIÓN · 13 mar 2023 (ejercicio: no está pasando ahora)")
    assert m4["la_zona_esta_aguas_abajo"] is (zona != "S009")       # Carapongo no está en esa quebrada


def test_aguas_abajo_son_distancias_por_el_cauce_y_llegan_hasta_el_rio():
    m = simulacion.yaku("")["momentos"]["aguas_abajo"]
    nombres = [x["nombre"] for x in m["sectores"]]
    assert {"Pedregal Alto", "La Rivera", "3 de Octubre"} <= set(nombres) and m["desemboca_en"] == "Río Rímac"
    kms = [x["km_por_el_cauce"] for x in m["sectores"]]
    assert kms == sorted(kms) and kms[-1] <= m["largo_del_recorrido_km"]
    assert [x["nombre"] for x in m["sectores"] if x["recibe_el_mensaje"]] == ["Pedregal Alto"]
    assert m["recorrido"]["type"] == "LineString" and len(m["recorrido"]["coordinates"]) > 2
    assert m["para_el_mapa"]["encontrado"] is True and len(m["para_el_mapa"]["sectores_aguas_abajo"]) == len(nombres)
    assert not any("minuto" in clave or "tiempo" in clave or "llegada" in clave for x in m["sectores"] for clave in x)


def test_una_zona_que_no_existe_usa_el_ejemplo():
    s = simulacion.yaku("no existe")
    assert s["zona"]["id"] == "S030" and s["zona"]["elegida"] is False


# ------------------------------ solo lee ------------------------------

def test_la_simulacion_no_escribe_en_la_base_ni_envia_ni_usa_gemini(cliente, monkeypatch):
    def prohibido(*a, **k):
        raise AssertionError("la simulación guiada solo lee")
    for modulo, nombre in ((db, "guardar_reporte"), (db, "guardar_alerta"), (db, "suscribir"), (db, "anotar_nivel"),
                           (db, "poner_fecha_simulada"), (telegram, "enviar"), (gemini, "generar")):
        monkeypatch.setattr(modulo, nombre, prohibido)
    for consulta in ("", "?sector_id=S009", "?sector_id=La%20Rivera", "?sector_id=no%20existe"):
        r = cliente.get("/api/simulacion/yaku" + consulta)
        assert r.status_code == 200 and r.json()["hay_dato"] is True, consulta
    assert db.reportes_recientes(fecha="2023-03-13", solo_con_algo=False) == [] and db.reportes_recientes(solo_con_algo=False) == []
    assert db.alertas_recientes(fecha="2023-03-13") == [] and db.alertas_recientes() == []
    assert not hasattr(simulacion, "gemini") and not hasattr(simulacion, "asistente") and not hasattr(simulacion, "telegram")


def test_la_respuesta_no_dice_evacua_ni_alarma_ni_porcentaje(cliente):
    """Reglas del proyecto, también para lo que la guía muestra tal como llega del servidor."""
    texto = json.dumps(cliente.get("/api/simulacion/yaku").json(), ensure_ascii=False).lower()
    assert "evac" not in texto and "alarma" not in texto and "%" not in texto
    assert not re.search(r"llega(rá|ría)? en \d", texto)


# ------------------------------ la guía (web/yaku.js) ------------------------------

def textos_de_js(codigo: str) -> list:
    """Los textos que el código pasa por t("...") o t(`...`) (igual que en pruebas/test_web.py)."""
    return ([m.replace('\\"', '"') for m in re.findall(r"(?<![\w.])t\(\s*" + CADENA, codigo)]
            + re.findall(r"(?<![\w.])t\(\s*`([^`$]*)`", codigo))


def diccionario(archivo: str) -> dict:
    """{español: inglés} de un VIGIA.traducciones("en", {...}) escrito con una clave por línea."""
    codigo = (WEB / archivo).read_text(encoding="utf-8")
    return {clave.replace('\\"', '"'): valor.replace('\\"', '"')
            for clave, valor in re.findall(r"^\s*" + CADENA + r"\s*:\s*" + CADENA + r"\s*,?\s*$", codigo, re.M)}


def test_cada_texto_de_la_guia_tiene_ingles():
    propios, comunes = diccionario("yaku.js"), diccionario("textos-en.js")
    usados = textos_de_js(YAKU_JS)
    faltan = sorted({texto for texto in usados if texto and texto not in propios and texto not in comunes})
    assert not faltan, f"Agrega estos textos al diccionario de web/yaku.js: {faltan}"
    assert len(usados) > 90 and len(propios) > 90
    # Lo que este archivo traduce no pisa con otro inglés lo que ya estaba en web/textos-en.js
    distintos = {clave: (propios[clave], comunes[clave]) for clave in propios.keys() & comunes.keys() if propios[clave] != comunes[clave]}
    assert not distintos, distintos
    # Cada hueco {nombre} del español está también en el inglés
    for es, en in propios.items():
        assert set(re.findall(r"\{\w+\}", es)) == set(re.findall(r"\{\w+\}", en)), es


def test_los_textos_de_la_guia_cumplen_las_reglas_del_proyecto():
    textos = diccionario("yaku.js")
    todo = " ".join([*textos, *textos.values(), *textos_de_js(YAKU_JS)]).lower()
    assert "evac" not in todo                                   # nunca "evacúa"
    assert "alarm" not in todo                                  # VIGÍA nunca emite "alarma"
    assert "%" not in todo and "probab" not in todo             # el riesgo es un índice de 0 a 100
    assert "seguro" not in todo and "segura" not in todo and "safe" not in todo     # ningún lugar se llama seguro
    # Los kilómetros son distancia por el cauce: del tiempo de llegada solo se dice que NO se calcula
    assert set(re.findall(r"(\w+) tiempo de llegada", todo)) == {"no"} and set(re.findall(r"(\w+) arrival time", todo)) == {"not"}
    assert "no calcula cuánto tarda un huaico" in todo
    # Lo recreado se dice, y también de qué aviso se trata
    assert "recreado: el reporte del vecino y el mensaje de telegram." in todo
    assert "del aviso de activación de quebradas, el senamhi no conserva archivo de 2023." in todo
    assert "no sabemos qué quebrada se activó cada día" in todo


def test_la_guia_no_llama_al_asistente_y_publica_su_puerta(cliente):
    assert "/api/simulacion/yaku" in YAKU_JS and "/api/chat" not in YAKU_JS and "/api/reportar" not in YAKU_JS
    assert "window.YAKU = { abrir: () => abrir(0), salir, activa: () => enMarcha }" in YAKU_JS
    assert 'getElementById("rep-dia")' in YAKU_JS               # el día se cambia con el mecanismo de siempre
    pagina = cliente.get("/").text
    assert '<script src="/static/yaku.js"></script>' in pagina and '<link rel="stylesheet" href="/static/yaku.css">' in pagina
    assert pagina.index("/static/yaku.js") > pagina.index("/static/copiloto.js")       # usa lo de los anteriores
    assert cliente.get("/static/yaku.js").status_code == 200 and cliente.get("/static/yaku.css").status_code == 200
    assert 'body.con-yaku #rep-dia' in (WEB / "yaku.css").read_text(encoding="utf-8")   # la lista de fechas ya no se ve
