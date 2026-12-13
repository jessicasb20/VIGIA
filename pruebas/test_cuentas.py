"""Pruebas de las cuentas con Amazon Cognito y "Mis lugares" (app/cuentas.py).

No usan internet ni AWS: aquí mismo se fabrica una llave RSA, se firman tokens como los firmaría Cognito y
se reemplaza la única función que sale a internet (cuentas.descargar_llaves). La comprobación de la firma es
la de verdad (PyJWT). DynamoDB se prueba con una tabla de mentira. La aplicación de prueba solo tiene este
router, así no depende de app/main.py.
"""
import json
import logging
import re
import time
from pathlib import Path

import httpx2
import jwt
import pytest
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app import cuentas, db
from app import herramientas as h

RAIZ = Path(__file__).resolve().parent.parent
POOL, CLIENTE, DOMINIO = "us-east-2_PruebaVIG", "cliente-de-prueba-123", "vigia-prueba.auth.us-east-2.amazoncognito.com"
EMISOR = f"https://cognito-idp.us-east-2.amazonaws.com/{POOL}"
SUB, CORREO = "0a1b2c3d-1111-2222-3333-444455556666", "vecina.de.prueba@example.com"
KID = "llave-de-prueba"

LLAVE = rsa.generate_private_key(public_exponent=65537, key_size=2048)
OTRA_LLAVE = rsa.generate_private_key(public_exponent=65537, key_size=2048)


def jwks(llave=LLAVE, kid=KID) -> dict:
    publica = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(llave.public_key()))
    return {"keys": [{**publica, "kid": kid, "alg": "RS256", "use": "sig"}]}


def token(llave=LLAVE, kid=KID, **cambios) -> str:
    ahora = int(time.time())
    datos = {"sub": SUB, "email": CORREO, "email_verified": True, "iss": EMISOR, "aud": CLIENTE,
             "token_use": "id", "iat": ahora, "auth_time": ahora, "exp": ahora + 3600, **cambios}
    return jwt.encode({k: v for k, v in datos.items() if v is not None}, llave, algorithm="RS256", headers={"kid": kid})


@pytest.fixture(autouse=True)
def cognito_de_prueba(monkeypatch):
    """Cuentas encendidas con un grupo de usuarios inventado; las llaves públicas son las de aquí."""
    monkeypatch.setenv("COGNITO_POOL_ID", POOL)
    monkeypatch.setenv("COGNITO_CLIENT_ID", CLIENTE)
    monkeypatch.setenv("COGNITO_DOMINIO", DOMINIO)
    monkeypatch.delenv("TABLA_LUGARES", raising=False)
    pedidas = []
    monkeypatch.setattr(cuentas, "descargar_llaves", lambda url: pedidas.append(url) or jwks())
    cuentas._llaves.update(emisor="", hora=0.0, por_kid={})
    cuentas._pedidos.clear()
    return pedidas


@pytest.fixture
def cliente():
    app = FastAPI()
    app.include_router(cuentas.router)
    return TestClient(app)


def con(tok=None) -> dict:
    return {"Authorization": "Bearer " + (tok or token())}


def sector(n=0) -> dict:
    return h._sectores()[n][0]


# ----- verificar(): la firma de verdad -----

def test_un_token_bueno_pasa_y_solo_sale_el_sub_y_el_correo(cognito_de_prueba):
    assert cuentas.verificar(token()) == {"sub": SUB, "email": CORREO}
    assert cognito_de_prueba == [EMISOR + "/.well-known/jwks.json"]


def test_las_llaves_se_piden_una_sola_vez(cognito_de_prueba):
    for _ in range(5):
        cuentas.verificar(token())
    assert len(cognito_de_prueba) == 1


@pytest.mark.parametrize("cambios", [
    {"exp": int(time.time()) - 600},                 # vencido
    {"aud": "otro-cliente"},                         # de otra aplicación del mismo grupo
    {"token_use": "access"},                         # un access token no es una sesión de la web
    {"token_use": None},
    {"exp": None},
    {"sub": None},
])
def test_un_token_nuestro_que_no_vale_es_sesion_invalida(cambios):
    with pytest.raises(cuentas.SesionInvalida):
        cuentas.verificar(token(**cambios))


def test_la_firma_de_otra_llave_no_pasa():
    with pytest.raises(cuentas.SesionInvalida):
        cuentas.verificar(token(llave=OTRA_LLAVE))


def test_un_token_retocado_no_pasa():
    cabecera, cuerpo, firma = token().split(".")
    falso = jwt.utils.base64url_encode(json.dumps({**jwt.decode(token(), options={"verify_signature": False}), "sub": "otra-persona"}).encode()).decode()
    with pytest.raises(cuentas.SesionInvalida):
        cuentas.verificar(".".join([cabecera, falso, firma]))


def test_sin_firma_o_con_otro_algoritmo_no_pasa():
    datos = jwt.decode(token(), options={"verify_signature": False})
    with pytest.raises(cuentas.SesionInvalida):
        cuentas.verificar(jwt.encode(datos, None, algorithm="none", headers={"kid": KID}))
    with pytest.raises(cuentas.SesionInvalida):
        cuentas.verificar(jwt.encode(datos, "una-clave-compartida-de-mas-de-32-caracteres", algorithm="HS256", headers={"kid": KID}))


def test_un_token_de_otro_emisor_no_es_nuestro_y_devuelve_none(cognito_de_prueba):
    assert cuentas.verificar(token(iss="https://accounts.google.com")) is None
    assert cuentas.verificar(token(iss=EMISOR.replace("PruebaVIG", "OtroGrupo"))) is None
    assert cuentas.verificar("esto-no-es-un-token") is None
    assert cuentas.verificar("") is None
    assert cognito_de_prueba == []                    # para decir "no es nuestro" no hace falta salir a internet


def test_un_kid_desconocido_vuelve_a_pedir_las_llaves_una_vez(cognito_de_prueba, monkeypatch):
    cuentas.verificar(token())
    with pytest.raises(cuentas.SesionInvalida):       # recién pedidas: no se insiste
        cuentas.verificar(token(llave=OTRA_LLAVE, kid="nueva"))
    assert len(cognito_de_prueba) == 1
    # Cognito cambió sus llaves: pasado el rato de espera se piden otra vez y el token nuevo pasa
    cuentas._llaves["hora"] -= cuentas.LLAVES_ESPERA_S + 1
    monkeypatch.setattr(cuentas, "descargar_llaves", lambda url: cognito_de_prueba.append(url) or jwks(OTRA_LLAVE, "nueva"))
    assert cuentas.verificar(token(llave=OTRA_LLAVE, kid="nueva"))["sub"] == SUB
    assert len(cognito_de_prueba) == 2


def test_sin_internet_es_sin_conexion_y_no_sesion_invalida(monkeypatch):
    def falla(url):
        raise httpx2.ConnectError("sin red")
    monkeypatch.setattr(cuentas, "descargar_llaves", falla)
    with pytest.raises(cuentas.SinConexion):
        cuentas.verificar(token())


def test_con_las_llaves_ya_leidas_un_corte_de_red_no_tumba_las_sesiones(monkeypatch):
    cuentas.verificar(token())
    cuentas._llaves["hora"] -= cuentas.LLAVES_MINUTOS * 60 + 1     # toca renovarlas, pero no hay red

    def falla(url):
        raise httpx2.ConnectError("sin red")
    monkeypatch.setattr(cuentas, "descargar_llaves", falla)
    assert cuentas.verificar(token())["sub"] == SUB


def test_persona_de_es_un_numero_negativo_fijo_que_no_delata_a_nadie():
    a = cuentas.persona_de(SUB)
    assert a < 0 and a == cuentas.persona_de(SUB) and a != cuentas.persona_de(SUB + "x")
    assert SUB not in str(a)


# ----- Sin variables: no hay cuentas -----

def test_sin_variables_todo_queda_apagado(cliente, monkeypatch):
    monkeypatch.delenv("COGNITO_DOMINIO")
    assert cuentas.configurada() is False
    assert cuentas.verificar(token()) is None
    assert cliente.get("/api/cuenta/config").json() == {"activa": False, "dominio": "", "cliente": "", "region": ""}
    assert cliente.get("/api/mis_lugares", headers=con()).status_code == 503


def test_config_da_a_la_web_lo_que_necesita(cliente, monkeypatch):
    monkeypatch.setenv("COGNITO_DOMINIO", "https://" + DOMINIO + "/")
    assert cliente.get("/api/cuenta/config").json() == {"activa": True, "dominio": DOMINIO, "cliente": CLIENTE, "region": "us-east-2"}


# ----- Mis lugares (SQLite) -----

def test_sin_sesion_o_con_una_sesion_mala_responde_401(cliente):
    for cabeceras in ({}, {"Authorization": "Bearer "}, {"Authorization": "Basic abc"}, con(token(exp=1)),
                      con(token(iss="https://accounts.google.com")), con("cualquier-cosa")):
        r = cliente.get("/api/mis_lugares", headers=cabeceras)
        assert r.status_code == 401 and r.json()["detail"] == cuentas.SESION_INVALIDA
    assert cliente.put("/api/mis_lugares/casa", json={"sector_id": sector()["id"]}).status_code == 401
    assert cliente.delete("/api/cuenta").status_code == 401


def test_si_no_se_pueden_leer_las_llaves_responde_503_y_no_401(cliente, monkeypatch):
    def falla(url):
        raise httpx2.ConnectError("sin red")
    monkeypatch.setattr(cuentas, "descargar_llaves", falla)
    assert cliente.get("/api/mis_lugares", headers=con()).status_code == 503


def test_guardar_ver_cambiar_y_quitar_lugares(cliente):
    casa, trabajo = sector(0), sector(5)
    assert cliente.get("/api/mis_lugares", headers=con()).json() == {"lugares": [], "claves": list(cuentas.CLAVES)}
    cliente.put("/api/mis_lugares/trabajo", json={"sector_id": trabajo["id"]}, headers=con())
    r = cliente.put("/api/mis_lugares/casa", json={"sector_id": casa["id"]}, headers=con())
    assert r.status_code == 200
    lugares = r.json()["lugares"]
    assert [x["clave"] for x in lugares] == ["casa", "trabajo"]            # en el orden de CLAVES
    assert lugares[0] == {"clave": "casa", "sector_id": casa["id"], "sector": casa["nombre"],
                          "nivel": h.alerta(casa["id"])["nivel_alerta"]}
    assert all(x["nivel"] in h.NIVELES_ALERTA for x in lugares)              # el nivel va escrito
    # Guardar otra vez la misma clave la reemplaza
    cliente.put("/api/mis_lugares/casa", json={"sector_id": trabajo["id"]}, headers=con())
    assert cliente.get("/api/mis_lugares", headers=con()).json()["lugares"][0]["sector_id"] == trabajo["id"]
    r = cliente.delete("/api/mis_lugares/casa", headers=con())
    assert [x["clave"] for x in r.json()["lugares"]] == ["trabajo"]


def test_el_nivel_es_el_del_dia_simulado_si_se_pide(cliente):
    s = sector(0)
    cliente.put("/api/mis_lugares/casa", json={"sector_id": s["id"]}, headers=con())
    lugar = cliente.get("/api/mis_lugares?fecha=2023-03-13", headers=con()).json()["lugares"][0]
    assert lugar["nivel"] == h.alerta(s["id"], "2023-03-13")["nivel_alerta"]


def test_solo_las_claves_fijas_y_sectores_que_existen(cliente):
    s = sector()["id"]
    assert cliente.put("/api/mis_lugares/mi_casita", json={"sector_id": s}, headers=con()).status_code == 404
    assert cliente.delete("/api/mis_lugares/mi_casita", headers=con()).status_code == 404
    assert cliente.put("/api/mis_lugares/casa", json={"sector_id": "S999"}, headers=con()).status_code == 422
    assert cliente.put("/api/mis_lugares/casa", json={"sector_id": sector()["nombre"]}, headers=con()).status_code == 422
    assert cliente.put("/api/mis_lugares/casa", json={}, headers=con()).status_code == 422
    assert cliente.get("/api/mis_lugares", headers=con()).json()["lugares"] == []


def test_cada_persona_ve_solo_lo_suyo_y_borrar_la_cuenta_borra_todo_lo_suyo(cliente):
    otra = con(token(sub="otra-persona", email="otra@example.com"))
    cliente.put("/api/mis_lugares/casa", json={"sector_id": sector(0)["id"]}, headers=con())
    cliente.put("/api/mis_lugares/colegio", json={"sector_id": sector(1)["id"]}, headers=con())
    cliente.put("/api/mis_lugares/casa", json={"sector_id": sector(2)["id"]}, headers=otra)
    assert len(cliente.get("/api/mis_lugares", headers=con()).json()["lugares"]) == 2
    assert cliente.delete("/api/cuenta", headers=con()).json() == {"ok": True, "borrados": 2}
    assert cliente.get("/api/mis_lugares", headers=con()).json()["lugares"] == []
    assert [x["sector_id"] for x in cliente.get("/api/mis_lugares", headers=otra).json()["lugares"]] == [sector(2)["id"]]


def test_en_la_base_no_queda_el_correo_ni_el_sub(cliente, caplog):
    with caplog.at_level(logging.DEBUG):
        cliente.put("/api/mis_lugares/casa", json={"sector_id": sector()["id"]}, headers=con())
        cliente.get("/api/mis_lugares", headers=con(token(exp=1)))
    with db.conexion() as c:
        filas = [tuple(f) for f in c.execute("SELECT * FROM mis_lugares")]
    assert len(filas) == 1 and filas[0][0] == cuentas.persona_de(SUB)
    for texto in (str(filas), Path(db.RUTA).read_bytes().decode("latin-1"), caplog.text):
        assert SUB not in texto and CORREO not in texto


def test_el_limite_por_persona_corta_antes_de_mirar_el_token(cliente, monkeypatch):
    monkeypatch.setattr(cuentas, "PEDIDOS_POR_MINUTO", 3)
    codigos = [cliente.get("/api/mis_lugares", headers=con()).status_code for _ in range(5)]
    assert codigos == [200, 200, 200, 429, 429]


# ----- Mis lugares (DynamoDB, con una tabla de mentira) -----

class TablaDeMentira:
    """Lo justo de la interfaz Table de boto3: put_item, delete_item y query por pk (nunca scan)."""

    def __init__(self):
        self.items, self.llamadas = {}, []

    def put_item(self, Item):
        self.llamadas.append("put_item")
        self.items[(Item["pk"], Item["sk"])] = dict(Item)

    def delete_item(self, Key):
        self.llamadas.append("delete_item")
        self.items.pop((Key["pk"], Key["sk"]), None)

    def query(self, KeyConditionExpression, **otros):
        self.llamadas.append("query")
        # La condición tiene que ser pk = ... Y sk empieza con LUGAR#
        pk_igual, sk_empieza = KeyConditionExpression._values
        assert pk_igual._values[0].name == "pk" and sk_empieza._values[0].name == "sk"
        pk, prefijo = pk_igual._values[1], sk_empieza._values[1]
        return {"Items": [dict(i) for (p, s), i in sorted(self.items.items()) if p == pk and s.startswith(prefijo)]}


@pytest.fixture
def tabla(monkeypatch):
    tabla = TablaDeMentira()
    monkeypatch.setenv("TABLA_LUGARES", "vigia-lugares-prueba")
    monkeypatch.setattr(cuentas, "_tabla", lambda: tabla)
    return tabla


def test_con_dynamodb_se_guarda_con_la_persona_en_la_clave_y_nada_mas(cliente, tabla):
    s, quien = sector(3), cuentas.persona_de(SUB)
    r = cliente.put("/api/mis_lugares/casa", json={"sector_id": s["id"]}, headers=con())
    assert r.json()["lugares"][0]["sector"] == s["nombre"]
    (item,) = tabla.items.values()
    assert item["pk"] == f"P#{quien}" and item["sk"] == "LUGAR#casa" and item["sector_id"] == s["id"]
    assert set(item) == {"pk", "sk", "sector_id", "guardado"}
    assert SUB not in str(item) and CORREO not in str(item)
    # Nada quedó en SQLite
    with db.conexion() as c:
        assert not c.execute("SELECT name FROM sqlite_master WHERE name = 'mis_lugares'").fetchall()


def test_con_dynamodb_cada_persona_ve_lo_suyo_y_se_borra_sin_recorrer_la_tabla(cliente, tabla):
    otra = con(token(sub="otra-persona"))
    cliente.put("/api/mis_lugares/casa", json={"sector_id": sector(0)["id"]}, headers=con())
    cliente.put("/api/mis_lugares/otro", json={"sector_id": sector(1)["id"]}, headers=con())
    cliente.put("/api/mis_lugares/casa", json={"sector_id": sector(2)["id"]}, headers=otra)
    assert [x["clave"] for x in cliente.get("/api/mis_lugares", headers=con()).json()["lugares"]] == ["casa", "otro"]
    assert [x["clave"] for x in cliente.delete("/api/mis_lugares/otro", headers=con()).json()["lugares"]] == ["casa"]
    assert cliente.delete("/api/cuenta", headers=con()).json()["borrados"] == 1
    assert list(tabla.items) == [(f"P#{cuentas.persona_de('otra-persona')}", "LUGAR#casa")]
    assert set(tabla.llamadas) <= {"put_item", "delete_item", "query"}


def test_si_dynamodb_falla_responde_503_con_un_mensaje_para_el_vecino(cliente, tabla, monkeypatch, caplog):
    def falla(**_):
        raise ClientError({"Error": {"Code": "ProvisionedThroughputExceededException", "Message": "x"}}, "Query")
    monkeypatch.setattr(tabla, "query", falla)
    with caplog.at_level(logging.WARNING):
        r = cliente.get("/api/mis_lugares", headers=con())
    assert r.status_code == 503 and r.json()["detail"] == cuentas.SIN_GUARDAR
    assert "ProvisionedThroughputExceededException" in caplog.text and str(cuentas.persona_de(SUB)) not in caplog.text


def test_la_condicion_de_la_consulta_es_por_pk():
    """La tabla de mentira lee la condición por dentro: que siga siendo la de boto3."""
    condicion = Key("pk").eq("P#1") & Key("sk").begins_with("LUGAR#")
    assert condicion._values[0]._values[1] == "P#1" and condicion._values[1]._values[1] == "LUGAR#"


# ----- Los textos -----

def test_los_textos_de_cuentas_respetan_las_reglas_de_vigia():
    """Ni "evacúa", ni "alarma", ni "%", ni decir que algo es seguro: ni en el servidor ni en la web."""
    for archivo in ("app/cuentas.py", "web/cuenta.js"):
        texto = (RAIZ / archivo).read_text(encoding="utf-8").lower()
        for prohibida in ("evacúa", "evacua", "evacuate", "alarma", "alarm"):
            assert prohibida not in texto, f"{archivo}: {prohibida}"
    # En lo que lee la persona (los textos de t("...") y sus traducciones): sin "%" y sin "seguro" / "safe"
    web = (RAIZ / "web/cuenta.js").read_text(encoding="utf-8")
    frases = re.findall(r'"((?:[^"\\]|\\.)*)"', web)
    for frase in frases:
        assert "%" not in frase, frase
        assert not re.search(r"\bsegur[oa]s?\b|\bsafe\b", frase.lower()), frase
    for mensaje in (cuentas.SESION_INVALIDA, cuentas.SIN_CUENTAS, cuentas.SIN_COMPROBAR, cuentas.SIN_GUARDAR, cuentas.MUCHOS_PEDIDOS):
        assert "%" not in mensaje and "segur" not in mensaje.lower()


def test_la_web_no_guarda_la_sesion_fuera_de_su_sitio_ni_manda_el_token_a_otro_lado():
    web = (RAIZ / "web/cuenta.js").read_text(encoding="utf-8")
    assert "vigia_cuenta" in web and "code_challenge_method" in web and "S256" in web
    assert "client_secret" not in web                      # cliente público: sin secreto
    assert "response_type=token" not in web                # nada de flujo implícito
