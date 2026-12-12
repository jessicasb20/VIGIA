"""Pruebas de "Mi zona": la respuesta que junta el nivel de hoy, por qué, las próximas 48 horas, qué hacer,
el espacio abierto más cercano y los reportes de vecinos (herramientas.mi_zona y GET /api/mi_zona).

Es la cadena que pide el reto: índice del modelo → nivel de alerta → qué hacer. No usa Gemini ni internet.
"""
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app import avisos, db, main
from app import herramientas as h

ARRIBA = (-11.9221, -76.7023)        # parte alta de la quebrada Pedregal: aguas arriba del sector Pedregal Alto (S030)


@pytest.fixture
def cliente(monkeypatch):
    monkeypatch.setattr(main.actualizar, "en_segundo_plano", lambda: False)
    return TestClient(main.app)


def oficial(peligro: str, momento: str) -> list:
    """Los pasos tal como están en data/que_hacer.json (texto de gob.pe)."""
    return h._leer("que_hacer.json")[peligro][momento]


# ------------------------------ la cadena: índice → nivel → acciones ------------------------------

def test_un_dia_tranquilo_el_nivel_es_normal_y_las_acciones_son_las_oficiales_de_prepararse(datos):
    z = h.mi_zona("S030")
    assert z["encontrado"] and z["sector"] == {"id": "S030", "nombre": "Pedregal Alto", "poblacion": 726,
                                               "colegios": 1, "centros_de_salud": 1}
    assert z["nivel_alerta"] == "normal" and z["numero_de_nivel"] == 1 and z["niveles_posibles"] == h.NIVELES_ALERTA
    assert not z["hay_detonante"] and z["razones"] == [] and z["datos_que_faltan"] == []
    cadena = z["cadena"]
    assert cadena["indice"] == z["riesgo"]["indice"] == 86 and cadena["nivel_de_riesgo"] == "alto"
    assert cadena["peligro"] == "huaico" and cadena["nivel_alerta"] == "normal"
    assert (cadena["aviso"], cadena["lluvia"]) == ("sin aviso", "no sube la alerta")
    assert cadena["aviso_cuenta_desde"] == "Nivel 3" and cadena["lluvia_cuenta_desde_mm"] == 15
    # Las acciones son las primeras recomendaciones oficiales del momento que toca, sin cambiarles una letra
    assert z["que_hacer"]["acciones"] == oficial("huaico", "preparate")[:3] and cadena["acciones"] == 3
    assert z["que_hacer"]["recomendaciones"][0]["pasos"] == oficial("huaico", "preparate")
    assert "gob.pe" in z["que_hacer"]["url"]


@pytest.mark.parametrize("sector, nivel, numero", [("Pedregal Alto", "alerta alta", 4), ("Carapongo", "alerta", 3),
                                                   ("Las Brisas de Huachipa", "atención", 2)])
def test_con_aviso_del_senamhi_el_nivel_sube_segun_el_terreno(datos, sector, nivel, numero):
    datos["senamhi/aviso_hoy.json"].update({"vigente": True, "cubre_lurigancho": True, "nivel": "Nivel 3", "fin": "mañana"})
    z = h.mi_zona(sector)
    assert (z["nivel_alerta"], z["numero_de_nivel"]) == (nivel, numero) and z["hay_detonante"]
    assert z["cadena"]["aviso"] == z["aviso"]["estado"] == "sube la alerta" and z["aviso"]["nivel"] == "Nivel 3"
    assert len(z["razones"]) == 1 and "SENAMHI" in z["razones"][0]
    assert "alarma" not in z["nivel_alerta"]                       # VIGÍA nunca emite "alarma"


def test_con_alerta_alta_las_acciones_son_las_de_un_mensaje_de_alerta_no_de_alarma(datos):
    datos["pronostico.json"]["distrito"]["maximo_mm"] = 22.0
    z = h.mi_zona("Pedregal Alto")
    assert z["nivel_alerta"] == "alerta alta" and z["cadena"]["lluvia"] == z["lluvia"]["estado"] == "sube la alerta"
    assert z["lluvia"]["mm_distrito_maximo"] == 22.0 and z["lluvia"]["umbral_mm"] == 15 and z["lluvia"]["supera_umbral"]
    assert z["que_hacer"]["acciones"] == oficial("huaico", "alerta")[:3]
    # Lo de "alarma" queda más abajo, para desplegar: está en las recomendaciones, no entre las tres primeras
    assert [r["pasos"] for r in z["que_hacer"]["recomendaciones"]] == [oficial("huaico", "alerta"), oficial("huaico", "alarma")]


def test_en_un_sector_de_inundacion_las_acciones_son_las_de_inundacion(datos):
    datos["pronostico.json"]["distrito"]["maximo_mm"] = 22.0
    z = h.mi_zona("Alameda de Huachipa")
    assert z["cadena"]["peligro"] == z["riesgo"]["peligro_principal"] == "inundación"
    assert z["que_hacer"]["peligro"] == "inundación" and z["que_hacer"]["acciones"] == oficial("inundación", "alerta")[:3]


def test_un_aviso_de_nivel_bajo_se_muestra_pero_no_sube_el_nivel(datos):
    datos["senamhi/aviso_hoy.json"].update({"vigente": True, "cubre_lurigancho": True, "nivel": "Nivel 2"})
    z = h.mi_zona("Pedregal Alto")
    assert z["nivel_alerta"] == "normal" and z["aviso"]["estado"] == "no sube la alerta" and z["aviso"]["nivel"] == "Nivel 2"


def test_si_faltan_datos_se_dice_y_normal_no_se_da_por_seguro(datos):
    datos["pronostico.json"]["hasta_utc"] = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    datos["senamhi/aviso_hoy.json"]["fecha_consulta"] = "2026-01-01T13:00-05:00"
    z = h.mi_zona("Pedregal Alto")
    assert z["nivel_alerta"] == "normal" and len(z["datos_que_faltan"]) == 2
    assert (z["aviso"]["estado"], z["lluvia"]["estado"]) == ("sin actualizar", "sin actualizar")


def test_cita_la_fuente_y_la_hora_de_cada_dato_y_nunca_dice_evacua(datos):
    z = h.mi_zona("Pedregal Alto")
    fuentes = " | ".join(f["fuente"] for f in z["fuentes"])
    for parte in ("SageMaker", "SENAMHI", "GFS", "gob.pe", "OpenStreetMap"):
        assert parte in fuentes, parte
    assert all(f["hora_dato"] for f in z["fuentes"])
    assert "no reemplaza" in z["aviso_legal"].lower() and z["generado"].endswith("-05:00")
    # Lo que escribe VIGÍA (no el texto oficial de gob.pe, que sí habla de evacuar ante una alarma)
    propio = " ".join([z["nota"], z["cadena"]["regla"], h.NOTA_SIN_ALARMAS, h.alerta("Pedregal Alto")["nota"]]).lower()
    assert "evac" not in propio and "115" in z["nota"]
    assert [t["numero"] for t in z["telefonos"]][:3] == ["105", "115", "116"]
    # El riesgo es un índice de 0 a 100, nunca un porcentaje
    assert "%" not in str(z["cadena"]) and "no es la probabilidad" in z["riesgo"]["indice_explicacion"]


# ------------------------------ espacio abierto ------------------------------

def test_si_ningun_espacio_cumple_se_da_el_menos_expuesto_y_se_dice_que_no_cumple(datos):
    espacio = h.mi_zona("Pedregal Alto")["espacio_abierto"]          # en Chosica centro casi no hay aptos
    assert espacio["hay_dato"] and espacio["cumple_el_criterio"] is False and espacio["lugar"]
    assert "No hay ningún espacio abierto con riesgo bajo" in espacio["mensaje"] and "NO cumplen" in espacio["menos_expuestos_nota"]
    assert espacio["lugar"]["rumbo"] in h.RUMBOS and "nunca cruces un cauce" in espacio["advertencia"]


def test_si_hay_un_espacio_de_riesgo_bajo_se_da_el_mas_cercano(datos):
    espacio = h.mi_zona("Alameda de Huachipa")["espacio_abierto"]
    assert espacio["cumple_el_criterio"] is True and espacio["lugar"]["indice_riesgo_alrededor"] < 30
    assert all(espacio["lugar"]["distancia_m"] <= otro["distancia_m"] for otro in espacio["otros"])
    assert "No son puntos de evacuación oficiales" in espacio["advertencia"]


@pytest.mark.parametrize("hacia, rumbo", [((0, 0.01), "norte"), ((0.01, 0), "este"), ((0, -0.01), "sur"),
                                          ((-0.01, 0), "oeste"), ((0.01, 0.01), "noreste"), ((-0.01, -0.01), "suroeste")])
def test_el_rumbo_dice_hacia_donde_queda_el_lugar(hacia, rumbo):
    assert h._rumbo(-76.70, -11.94, -76.70 + hacia[0], -11.94 + hacia[1]) == rumbo


# ------------------------------ reportes de vecinos ------------------------------

def test_los_reportes_de_aguas_arriba_salen_sin_nada_de_quien_reporto(datos):
    assert h.mi_zona("S030")["reportes"]["cantidad"] == 0
    foto = {"ok": True, "tipo": "huaico", "gravedad": "alta", "confianza": 0.9, "parece_captura": False,
            "descripcion": "Flujo de lodo y piedras por una calle.", "modelo": "modelo-de-prueba"}
    avisos.procesar_reporte(987654321, *ARRIBA, foto, "", datetime.now(db.LIMA) - timedelta(minutes=5))
    vecinos = h.mi_zona("S030")["reportes"]
    assert vecinos["cantidad"] == 1 and 4 <= vecinos["el_mas_reciente_hace_minutos"] <= 6
    reporte = vecinos["reportes"][0]
    assert reporte["estado"] == "no verificado" and reporte["donde"].startswith("aguas arriba")
    assert "no verificad" in vecinos["fuente"].lower() or "Ninguna está verificada" in vecinos["nota"]
    # Ni el chat ni el punto exacto de quien reportó
    assert "987654321" not in str(vecinos) and str(ARRIBA[0]) not in str(vecinos) and "lat" not in reporte
    assert h.mi_zona("Carapongo")["reportes"]["cantidad"] == 0      # otro sector, otra quebrada: no le llega


# ------------------------------ simulación de marzo de 2023 ------------------------------

def test_en_la_simulacion_responde_como_ese_dia_y_lo_dice():
    z = h.mi_zona("Pedregal Alto", "2023-03-13")
    assert z["repeticion"] and z["fecha_simulada"] == "2023-03-13" and "SIMULACIÓN" in z["repeticion_nota"]
    assert z["nivel_alerta"] == "alerta alta" and len(z["razones"]) == 2 and z["hubo_huaicos_en_el_distrito"]
    assert z["aviso"]["nivel"] == "rojo" and z["cadena"]["aviso_cuenta_desde"] == "naranja"
    assert z["que_hacer"]["acciones"] == oficial("huaico", "alerta")[:3]


def test_el_18_de_marzo_hubo_huaicos_y_el_nivel_habria_sido_normal():
    """El día que VIGÍA no habría anticipado: Mi zona lo muestra tal cual."""
    z = h.mi_zona("Pedregal Alto", "2023-03-18")
    assert z["nivel_alerta"] == "normal" and not z["hay_detonante"] and z["hubo_huaicos_en_el_distrito"] is True


# ------------------------------ lugares que no se encuentran y la API ------------------------------

@pytest.mark.parametrize("lugar", ["Chosica", "Un lugar que no existe", "-12.12, -77.03"])
def test_un_lugar_que_no_es_un_sector_se_dice_sin_inventar(lugar):
    z = h.mi_zona(lugar)
    assert z["encontrado"] is False and z["mensaje"] and "nivel_alerta" not in z


def test_la_api_de_mi_zona(cliente, datos):
    r = cliente.get("/api/mi_zona?sector_id=S030")
    assert r.status_code == 200 and r.json() == {**h.mi_zona("S030"), "generado": r.json()["generado"],
                                                 "reportes": r.json()["reportes"]}
    assert r.json()["sector"]["nombre"] == "Pedregal Alto" and r.json()["cadena"]["nivel_alerta"] == "normal"
    por_nombre = cliente.get("/api/mi_zona", params={"sector_id": "Pedregal Alto"}).json()
    assert por_nombre["sector"]["id"] == "S030"
    simulado = cliente.get("/api/mi_zona?sector_id=S030&modo=repeticion_2023").json()
    assert simulado["repeticion"] and simulado["fecha_simulada"] == h.REPETICION_FECHA_INICIAL
    assert cliente.get("/api/mi_zona?sector_id=S030&fecha=2023-03-18").json()["nivel_alerta"] == "normal"
    assert cliente.get("/api/mi_zona?sector_id=Nada").json()["encontrado"] is False
    assert cliente.get("/api/mi_zona?sector_id=S030&modo=otro").status_code == 400
    assert cliente.get("/api/mi_zona").status_code == 422           # sin sector no hay respuesta
