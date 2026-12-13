"""Pruebas de Comunidad (app/comunidad.py, avisos.procesar_confirmacion y la vista web/comunidad.js).

No usan internet ni AWS: la sesión (Google y las cuentas), la IA de las fotos y Telegram están reemplazados; el
motor de DynamoDB se prueba con una tabla de mentira y las fotos con un S3 de mentira. Los reportes se hacen
"ahora" (recien()), porque la lista muestra las últimas 24 horas contando desde el reloj de verdad.
"""
import io
import re
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from PIL import Image

from app import avisos, comunidad, cuentas, db, reportes_web
from app import herramientas as h

WEB = Path(__file__).parent.parent / "web"
ARRIBA = (-11.9221, -76.7023)        # parte alta de la quebrada Pedregal (sector San Antonio)
LEJOS = (-12.0005, -76.8700)         # Carapongo, a más de 300 m de un cauce confirmado
CLIENTE = "1234567890-prueba.apps.googleusercontent.com"
VECINA = 101                         # quien reporta (por Telegram)
ABAJO_1, ABAJO_2, OTRO = 201, 202, 301


def recien():
    return datetime.now(db.LIMA)


def foto_ia(tipo="huaico", gravedad="alta"):
    return {"ok": True, "tipo": tipo, "gravedad": gravedad, "confianza": 0.9, "parece_captura": False,
            "descripcion": "Flujo de lodo y piedras por una calle.", "modelo": "modelo-de-prueba"}


def imagen(lado=64) -> bytes:
    salida = io.BytesIO()
    Image.new("RGB", (lado, lado), (120, 90, 60)).save(salida, "JPEG")
    return salida.getvalue()


def de(token):
    return {"Authorization": "Bearer " + token}


def persona(token):
    return reportes_web.persona_de("sub-" + token)


class TablaDeMentira:
    """Lo que Comunidad usa de una tabla de DynamoDB (interfaz de recurso): put_item con condición y query por pk."""

    def __init__(self):
        self.filas, self.consultas, self.caida = {}, 0, False
        ya_existe = type("ConditionalCheckFailedException", (Exception,), {})
        self.meta = SimpleNamespace(client=SimpleNamespace(exceptions=SimpleNamespace(ConditionalCheckFailedException=ya_existe)))

    def put_item(self, Item, ConditionExpression=None):
        if self.caida:
            raise comunidad.BotoCoreError()
        assert not any(isinstance(v, float) for v in Item.values()), "DynamoDB no acepta float"
        assert "" not in Item.values() and None not in Item.values()
        clave = (Item["pk"], Item["sk"])
        if ConditionExpression is not None and clave in self.filas:
            raise self.meta.client.exceptions.ConditionalCheckFailedException()
        self.filas[clave] = dict(Item)

    def query(self, KeyConditionExpression, **otros):
        if self.caida:
            raise comunidad.BotoCoreError()
        self.consultas += 1
        pk = KeyConditionExpression.get_expression()["values"][1]
        # DynamoDB devuelve los números como Decimal
        return {"Items": [{k: Decimal(v) if isinstance(v, int) else v for k, v in f.items()}
                          for (p, _), f in sorted(self.filas.items()) if p == pk]}


class S3DeMentira:
    def __init__(self):
        self.objetos = {}

    def put_object(self, Bucket, Key, Body, ContentType):
        self.objetos[(Bucket, Key)] = (Body, ContentType)

    def generate_presigned_url(self, operacion, Params, ExpiresIn):
        return f"https://{Params['Bucket']}.s3.de-mentira/{Params['Key']}?operacion={operacion}&vale={ExpiresIn}"


@pytest.fixture
def com(monkeypatch):
    """El API de Comunidad y de los reportes web, con dos suscriptores aguas abajo de Pedregal y uno en otro lado."""
    monkeypatch.setenv("GOOGLE_CLIENT_ID", CLIENTE)
    monkeypatch.setattr(reportes_web, "verificar_token", lambda token: (_ for _ in ()).throw(ValueError("malo"))
                        if token == "token-malo" else {"sub": "sub-" + token, "email_verified": True})
    c = SimpleNamespace(mensajes=[], foto=foto_ia())

    def enviar(mensajes):
        c.mensajes.extend(mensajes)
        return {m["alerta_id"]: len(mensajes) for m in mensajes}

    monkeypatch.setattr(reportes_web.telegram, "enviar", enviar)
    monkeypatch.setattr(reportes_web.vision, "clasificar_foto", lambda datos: c.foto)
    de_verdad = h.aviso_vigente
    monkeypatch.setattr(avisos.h, "aviso_vigente", lambda ubicacion="", fecha="":
                        de_verdad(ubicacion, fecha) if fecha else {"vigente_en_lurigancho": False, "sube_la_alerta": False})
    reportes_web._fotos_por_ip.clear()
    reportes_web._en_curso.clear()
    comunidad._confirmaciones_por_ip.clear()
    db.suscribir(ABAJO_1, "S030", "Pedregal Alto")
    db.suscribir(ABAJO_2, "S018", "La Rivera")
    db.suscribir(OTRO, "S009", "Carapongo")
    aplicacion = FastAPI()
    aplicacion.include_router(reportes_web.router)
    aplicacion.include_router(comunidad.router)
    c.api = TestClient(aplicacion)
    return c


def reporte(chat=VECINA, punto=ARRIBA, clasificacion=None, minutos=0, fecha=""):
    """Un reporte por Telegram, hecho hace 'minutos'. Devuelve lo que dice avisos.procesar_reporte."""
    return avisos.procesar_reporte(chat, *punto, clasificacion or foto_ia(), fecha, recien() - timedelta(minutes=minutos))


def lista(c, token=None, **parametros):
    r = c.api.get("/api/comunidad", params=parametros, headers=de(token) if token else {})
    assert r.status_code == 200, r.text
    return r.json()


def confirmar(c, reporte_id, token, tipo="lo_veo"):
    return c.api.post(f"/api/comunidad/{reporte_id}/confirmar", json={"tipo": tipo}, headers=de(token) if token else {})


# ------------------------------ la lista ------------------------------

def test_sin_reportes_la_lista_sale_vacia_y_dice_que_nada_esta_verificado(com):
    d = lista(com)
    assert d["publicaciones"] == [] and d["horas"] == 24 and d["se_puede_confirmar"] is True
    assert "115" in d["nota"] and "116" in d["nota"] and "105" in d["nota"]
    assert "No reemplaza" in d["aviso_legal"] or "no reemplaza" in d["aviso_legal"].lower()


def test_solo_se_publican_huaicos_e_inundaciones_aceptados_y_sin_datos_de_la_persona(com):
    visto = reporte(minutos=5)["reporte_id"]
    reporte(chat=102, clasificacion=foto_ia("nada", "baja"))                       # la IA no vio nada
    reporte(chat=103, clasificacion={**foto_ia(), "parece_captura": True})          # captura: rechazada
    reporte(chat=104, clasificacion={"ok": False, "error": "sin cuota"})            # la IA no respondió
    r = com.api.get("/api/comunidad")
    d = r.json()
    assert [p["id"] for p in d["publicaciones"]] == [visto]
    p = d["publicaciones"][0]
    assert p["tipo"] == "huaico" and p["zona"] == "San Antonio" and p["etiqueta"] == "Sin verificar"
    assert p["hace_min"] in (4, 5) and p["lo_veo"] == 0 and p["ya_paso"] == 0 and p["tiene_foto"] is False
    assert p["descripcion"] == "Flujo de lodo y piedras por una calle." and p["gravedad"] == "alta"
    # Ni coordenadas, ni el chat de quien reportó
    assert "chat_id" not in p and "lat" not in p and "lon" not in p
    assert str(VECINA) not in r.text and "-11.92" not in r.text and "-76.70" not in r.text


def test_primero_van_los_reportes_de_la_zona_elegida_o_que_bajan_hacia_ella(com):
    en_pedregal = reporte(minutos=40)["reporte_id"]                                 # baja hacia Pedregal Alto (S030)
    en_carapongo = reporte(chat=102, punto=LEJOS, minutos=5)["reporte_id"]          # más nuevo, pero de otra zona
    assert [p["id"] for p in lista(com)["publicaciones"]] == [en_carapongo, en_pedregal]
    d = lista(com, sector_id="S030")
    assert [(p["id"], p["de_mi_zona"]) for p in d["publicaciones"]] == [(en_pedregal, True), (en_carapongo, False)]
    assert d["de_mi_zona"] == 1


def test_en_la_simulacion_solo_se_ven_los_reportes_de_ese_dia_simulado(com):
    de_hoy = reporte()["reporte_id"]
    del_13 = reporte(chat=102, fecha="2023-03-13")["reporte_id"]
    assert [p["id"] for p in lista(com)["publicaciones"]] == [de_hoy]
    d = lista(com, fecha="2023-03-13")
    assert [p["id"] for p in d["publicaciones"]] == [del_13] and d["repeticion"] is True
    assert lista(com, fecha="2023-03-14")["publicaciones"] == []
    assert com.api.get("/api/comunidad", params={"fecha": "2026-01-01"}).status_code == 400


# ------------------------------ confirmar ------------------------------

def test_confirmar_pide_sesion_y_cada_persona_cuenta_una_sola_vez(com):
    rid = reporte(clasificacion=foto_ia(gravedad="baja"))["reporte_id"]
    assert confirmar(com, rid, None).status_code == 401
    assert confirmar(com, rid, "token-malo").status_code == 401
    assert com.api.post(f"/api/comunidad/{rid}/confirmar", json={"tipo": "otra"}, headers=de("ana")).status_code == 422
    assert confirmar(com, 9999, "ana").status_code == 404
    primera = confirmar(com, rid, "ana").json()
    assert primera["nueva"] is True and primera["lo_veo"] == 1 and primera["nivel"] == "sin aviso"
    segunda = confirmar(com, rid, "ana").json()
    assert segunda["nueva"] is False and segunda["lo_veo"] == 1
    assert com.mensajes == []
    # Con sesión, la lista marca lo que esa persona ya confirmó; sin sesión, no marca nada
    assert lista(com, "ana")["publicaciones"][0]["yo"] == {"lo_veo": True, "ya_paso": False}
    assert lista(com, "beto")["publicaciones"][0]["yo"] == {"lo_veo": False, "ya_paso": False}
    assert lista(com)["publicaciones"][0]["yo"] == {"lo_veo": False, "ya_paso": False}


def test_dos_vecinos_que_tambien_lo_ven_en_30_minutos_envian_la_alerta_comunitaria(com):
    rid = reporte(clasificacion=foto_ia(gravedad="baja"), minutos=10)["reporte_id"]   # gravedad baja: no avisó a nadie
    assert confirmar(com, rid, "ana").json()["hubo_aviso"] is False and com.mensajes == []
    d = confirmar(com, rid, "beto").json()
    assert d["nivel"] == "alerta comunitaria" and d["hubo_aviso"] is True and d["avisados"] == 2
    assert d["sectores"] and set(d["sectores"]) <= {"Pedregal Alto", "La Rivera"}
    assert {m["chat_id"] for m in com.mensajes} == {ABAJO_1, ABAJO_2}                 # Carapongo es otra quebrada
    texto = com.mensajes[0]["texto"]
    assert "ALERTA COMUNITARIA" in texto and "3 vecinos reportaron un posible huaico" in texto
    assert "Aléjate del cauce" in texto and "115" in texto and "ninguna autoridad lo ha confirmado" in texto
    alerta = db.alertas_recientes(1)[0]
    assert alerta["reporte_id"] == rid and alerta["destinatarios"] == 2 and "2 vecinos confirmaron" in alerta["motivo"]
    assert lista(com)["publicaciones"][0]["alerta_comunitaria"] is True
    # Un tercero no repite la alerta (menos de 20 minutos)
    d = confirmar(com, rid, "carla").json()
    assert d["hubo_aviso"] is False and "hace menos de" in d["motivo"] and len(com.mensajes) == 2


def test_quien_reporto_no_puede_confirmar_su_propio_reporte(com):
    r = com.api.post("/api/reportar", params={"lat": ARRIBA[0], "lon": ARRIBA[1]}, content=imagen(),
                     headers={**de("ana"), "Content-Type": "image/jpeg"})
    assert r.status_code == 200 and r.json()["foto_guardada"] is False
    rid = r.json()["reporte_id"]
    com.mensajes.clear()
    assert confirmar(com, rid, "ana").status_code == 409
    assert lista(com, "ana")["publicaciones"][0]["es_mio"] is True
    assert lista(com, "beto")["publicaciones"][0]["es_mio"] is False
    assert confirmar(com, rid, "beto").json()["lo_veo"] == 1 and com.mensajes == []   # falta otra persona
    assert confirmar(com, rid, "ana", "ya_paso").status_code == 200                   # sí puede decir que ya pasó


def test_las_confirmaciones_viejas_no_cuentan_y_fuera_de_un_cauce_no_se_avisa(com):
    rid = reporte(minutos=50, clasificacion=foto_ia(gravedad="baja"))["reporte_id"]
    comunidad.confirmar_publicacion(rid, "lo_veo", persona("ana"), recien() - timedelta(minutes=45))
    d = confirmar(com, rid, "beto").json()                    # la de Ana fue hace 45 minutos
    assert d["lo_veo"] == 2 and d["hubo_aviso"] is False and "30 minutos" in d["motivo"] and com.mensajes == []
    lejos = reporte(chat=102, punto=LEJOS)["reporte_id"]      # a más de 300 m de un cauce confirmado
    confirmar(com, lejos, "ana")
    d = confirmar(com, lejos, "beto").json()
    assert d["hubo_aviso"] is False and "quebrada o río confirmado" in d["motivo"] and com.mensajes == []


def test_un_reporte_de_la_simulacion_solo_avisa_a_chats_en_esa_fecha_simulada(com):
    db.poner_fecha_simulada(ABAJO_2, "2023-03-18")
    rid = reporte(fecha="2023-03-18", clasificacion=foto_ia(gravedad="baja"))["reporte_id"]
    confirmar(com, rid, "ana")
    d = confirmar(com, rid, "beto").json()
    assert d["nivel"] == "alerta comunitaria" and d["repeticion"] is True
    assert [m["chat_id"] for m in com.mensajes] == [ABAJO_2] and "SIMULACIÓN" in com.mensajes[0]["texto"].upper()
    assert lista(com)["publicaciones"] == []                  # hoy no aparece


def test_dos_ya_paso_de_personas_distintas_lo_dicen_en_la_publicacion_y_no_envian_nada(com):
    rid = reporte()["reporte_id"]
    com.mensajes.clear()
    assert confirmar(com, rid, "ana", "ya_paso").json()["ya_paso_dicho"] is False
    assert confirmar(com, rid, "ana", "ya_paso").json()["ya_paso"] == 1
    assert confirmar(com, rid, "beto", "ya_paso").json()["ya_paso_dicho"] is True
    p = lista(com)["publicaciones"][0]
    assert p["ya_paso"] == 2 and p["ya_paso_dicho"] is True and p["lo_veo"] == 0 and com.mensajes == []


def test_hay_un_tope_de_confirmaciones_por_conexion(com, monkeypatch):
    rid = reporte()["reporte_id"]
    monkeypatch.setattr(comunidad, "MAX_CONFIRMACIONES_POR_IP", 2)
    assert confirmar(com, rid, "ana", "ya_paso").status_code == 200
    assert confirmar(com, rid, "beto", "ya_paso").status_code == 200
    assert confirmar(com, rid, "carla", "ya_paso").status_code == 429


# ------------------------------ las cuentas de VIGÍA (Cognito) ------------------------------

def test_con_una_cuenta_de_vigia_se_reporta_y_se_confirma_aunque_no_haya_google(com, monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID")
    assert com.api.post("/api/reportar", params={"lat": ARRIBA[0], "lon": ARRIBA[1]}, content=imagen(),
                        headers={**de("cuenta-ana"), "Content-Type": "image/jpeg"}).status_code == 503
    assert confirmar(com, 1, "cuenta-ana").status_code == 503

    def verificar(token):
        if token == "cuenta-vencida":
            raise cuentas.SesionInvalida()
        if token == "sin-conexion":
            raise cuentas.SinConexion()
        return {"sub": token, "email": "vecina@example.com"} if token.startswith("cuenta-") else None

    monkeypatch.setattr(cuentas, "configurada", lambda: True)
    monkeypatch.setattr(cuentas, "verificar", verificar)
    r = com.api.post("/api/reportar", params={"lat": ARRIBA[0], "lon": ARRIBA[1]}, content=imagen(),
                     headers={**de("cuenta-ana"), "Content-Type": "image/jpeg"})
    assert r.status_code == 200 and "vecina@example.com" not in r.text
    rid = r.json()["reporte_id"]
    assert db.reporte(rid)["chat_id"] == cuentas.persona_de("cuenta-ana") < 0
    assert confirmar(com, rid, "cuenta-vencida").status_code == 401
    assert confirmar(com, rid, "sin-conexion").status_code == 503
    assert confirmar(com, rid, "token-de-google").status_code == 401        # no es de Cognito y no hay Google
    assert confirmar(com, rid, "cuenta-beto").json()["lo_veo"] == 1
    with db.conexion() as con:
        assert "vecina@example.com" not in str(con.execute("SELECT * FROM comunidad_confirmaciones").fetchall())


# ------------------------------ el motor de DynamoDB y las fotos ------------------------------

@pytest.fixture
def aws(com, monkeypatch):
    """Comunidad con la tabla de DynamoDB y el bucket de mentira."""
    com.tabla, com.s3 = TablaDeMentira(), S3DeMentira()
    monkeypatch.setenv("TABLA_COMUNIDAD", "vigia-comunidad")
    monkeypatch.setenv("FOTOS_COMUNIDAD", "1")
    monkeypatch.setenv("VIGIA_BUCKET", "vigia-de-prueba")
    monkeypatch.setattr(comunidad, "_tabla", lambda: com.tabla)
    monkeypatch.setattr(comunidad, "_s3", lambda: com.s3)
    return com


def test_con_dynamodb_una_fila_por_publicacion_y_una_por_confirmacion(aws):
    rid = reporte(clasificacion=foto_ia(gravedad="baja"))["reporte_id"]
    assert lista(aws)["publicaciones"][0]["id"] == rid          # el de Telegram se publica al abrir Comunidad
    publicacion = aws.tabla.filas[(f"REP#{rid}", "PUB")]
    assert publicacion["tipo"] == "huaico" and publicacion["zona"] == "San Antonio"
    assert 6.9 * 86400 < publicacion["caduca"] - publicacion["ts"] <= 7 * 86400
    assert not {"lat", "lon", "chat_id", "persona"} & set(publicacion)
    assert confirmar(aws, rid, "ana").json()["nueva"] is True
    assert confirmar(aws, rid, "ana").json()["nueva"] is False   # la escritura con condición no la repite
    d = confirmar(aws, rid, "beto").json()
    assert d["nivel"] == "alerta comunitaria" and d["avisados"] == 2 and len(aws.mensajes) == 2
    claves = sorted(sk for _, sk in aws.tabla.filas)
    assert claves == sorted(["PUB", f"CONF#lo_veo#{persona('ana')}", f"CONF#lo_veo#{persona('beto')}"])
    assert all(f["caduca"] > f["ts"] for f in aws.tabla.filas.values())
    p = lista(aws, "ana")["publicaciones"][0]
    assert p["lo_veo"] == 2 and p["yo"]["lo_veo"] is True and p["alerta_comunitaria"] is True
    with db.conexion() as con:                                   # nada quedó en las tablas de SQLite
        assert not con.execute("SELECT name FROM sqlite_master WHERE name LIKE 'comunidad_%'").fetchall()


def test_si_dynamodb_no_responde_la_lista_sale_igual_y_confirmar_dice_que_no_se_pudo(aws):
    rid = reporte()["reporte_id"]
    aws.tabla.caida = True
    d = lista(aws)
    assert [p["id"] for p in d["publicaciones"]] == [rid] and d["se_puede_confirmar"] is False
    r = confirmar(aws, rid, "ana")
    assert r.status_code == 503 and "115" in r.json()["detail"]


def test_la_foto_de_un_reporte_aceptado_se_guarda_privada_y_se_ve_con_un_enlace_temporal(aws):
    r = aws.api.post("/api/reportar", params={"lat": ARRIBA[0], "lon": ARRIBA[1]}, content=imagen(2000),
                     headers={**de("ana"), "Content-Type": "image/jpeg"})
    d = r.json()
    assert r.status_code == 200 and d["foto_guardada"] is True
    rid, hoy = d["reporte_id"], recien().strftime("%Y-%m-%d")
    (bucket, clave), (cuerpo, tipo) = next(iter(aws.s3.objetos.items()))
    assert bucket == "vigia-de-prueba" and clave == f"fotos/{db.reporte(rid)['creado'][:10]}/{rid}.jpg" and tipo == "image/jpeg"
    assert clave.startswith(f"fotos/{hoy[:8]}")
    with Image.open(io.BytesIO(cuerpo)) as guardada:             # la reducida (1280 px), no la original de 2000
        assert max(guardada.size) == 1280 and not guardada.getexif()
    assert lista(aws)["publicaciones"][0]["tiene_foto"] is True
    enlace = aws.api.get(f"/api/comunidad/{rid}/foto").json()
    assert clave in enlace["url"] and "vale=600" in enlace["url"] and enlace["segundos"] == 600
    assert aws.api.get("/api/comunidad/9999/foto").status_code == 404


def test_no_se_guarda_la_foto_de_una_captura_ni_de_una_foto_sin_huaico_ni_sin_permiso(aws, monkeypatch):
    def enviar_foto(token):
        return aws.api.post("/api/reportar", params={"lat": ARRIBA[0], "lon": ARRIBA[1]}, content=imagen(),
                            headers={**de(token), "Content-Type": "image/jpeg"}).json()
    aws.foto = {**foto_ia(), "parece_captura": True}
    assert enviar_foto("ana")["foto_guardada"] is False
    aws.foto = foto_ia("nada", "baja")
    assert enviar_foto("beto")["foto_guardada"] is False
    aws.foto = {"ok": False, "error": "sin cuota"}
    assert enviar_foto("carla")["foto_guardada"] is False
    assert aws.s3.objetos == {} and not any(sk == "PUB" for _, sk in aws.tabla.filas)
    monkeypatch.delenv("FOTOS_COMUNIDAD")                        # esta instalación no guarda fotos
    aws.foto = foto_ia()
    d = enviar_foto("dora")
    assert d["foto_guardada"] is False and aws.s3.objetos == {}
    assert lista(aws)["publicaciones"][0]["tiene_foto"] is False
    assert aws.api.get(f"/api/comunidad/{d['reporte_id']}/foto").status_code == 404


def test_el_registro_no_lleva_coordenadas_ni_a_la_persona(com, caplog):
    rid = reporte(clasificacion=foto_ia(gravedad="baja"))["reporte_id"]
    with caplog.at_level("DEBUG"):
        confirmar(com, rid, "ana")
        confirmar(com, rid, "beto")
        lista(com, "ana")
    escrito = caplog.text
    assert "confirmación" in escrito
    for secreto in (str(persona("ana")), str(persona("beto")), "sub-ana", "-11.92", "-76.70", str(VECINA)):
        assert secreto not in escrito


# ------------------------------ los textos y la vista ------------------------------

PROHIBIDO = re.compile(r"evac[uú]|alarma|\d\s?%|llegar[áa] en|minutos? en llegar|es seguro|lugar seguro", re.I)


def test_los_textos_de_comunidad_respetan_las_reglas_de_vigia(com):
    rid = reporte(clasificacion=foto_ia(gravedad="baja"))["reporte_id"]
    confirmar(com, rid, "ana")
    d = confirmar(com, rid, "beto").json()
    textos = [m["texto"] for m in com.mensajes] + [d["motivo"], comunidad.NOTA, comunidad.NECESITA_CUENTA,
                                                   comunidad.NO_DISPONIBLE, lista(com)["nota"]]
    assert com.mensajes
    for texto in textos:
        assert not PROHIBIDO.search(texto), texto
    js = (WEB / "comunidad.js").read_text(encoding="utf-8")
    cadenas = re.findall(r'"((?:[^"\\]|\\.)*)"', js)
    assert len(cadenas) > 40
    for cadena in cadenas:
        assert not re.search(r"evac[uú]|evacuate|alarm|es seguro|lugar seguro|is safe|safe place", cadena, re.I), cadena


def test_la_vista_no_llama_a_gemini_y_siempre_dice_sin_verificar(com):
    js = (WEB / "comunidad.js").read_text(encoding="utf-8")
    assert "/api/chat" not in js and "/api/comunidad" in js
    assert '"Sin verificar"' in js and '"Yo también lo veo"' in js and '"Ya pasó"' in js
    assert "REPORTAR?.abrir()" in js and 'CUENTA?.entrar({ volver: "#comunidad" })' in js and "CUENTA.token()" in js
    for evento in ("vigia:dia", "vigia:avisos", "vigia:zona", "vigia:vista", "vigia:cuenta"):
        assert evento in js, evento
    assert 'href="tel:${numero}"' in js
    for telefono in ('["115", "Defensa Civil"]', '["116", "Bomberos"]', '["105", "Policía"]'):
        assert telefono in js
    ingles = js[js.index('VIGIA.traducciones("en"'):]
    for clave in ("Sin verificar", "Yo también lo veo", "Ya pasó", "Vecino de {zona}", "Ver foto"):
        assert f'"{clave}":' in ingles, clave
