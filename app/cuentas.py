"""Cuentas de VIGÍA con Amazon Cognito y "Mis lugares".

Para qué sirve una cuenta: la persona guarda sus lugares (casa, trabajo, colegio…) y ve el nivel de hoy de
cada uno en cualquier celular; y con esa misma sesión confirma reportes en Comunidad y reporta sin
identificarse cada vez. Sin cuenta, VIGÍA funciona igual que siempre.

Cómo funciona:
- La web manda a la pantalla de inicio de sesión de Cognito (web/cuenta.js) y recibe un "ID token".
- Aquí se comprueba ese token con las llaves públicas del grupo de usuarios: firma, emisor, cliente, que sea
  un ID token y que no haya vencido. Nadie entra con un token que no firmó nuestro Cognito.
- De la persona solo se guarda un número sacado del sha256 de su identificador (persona_de): nunca el correo.
  El correo queda en Amazon Cognito.
- "Mis lugares" se guarda en DynamoDB si está TABLA_LUGARES; si no, en la base SQLite de la app (así
  funciona en las PCs y en las pruebas sin AWS).

Variables (ver .env.example): COGNITO_POOL_ID, COGNITO_CLIENT_ID, COGNITO_DOMINIO y, opcional, TABLA_LUGARES.
Sin las tres primeras no hay cuentas: configurada() es False, verificar() devuelve None y la web no muestra
nada de cuentas.

Contrato (lo usan app/comunidad.py y app/reportes_web.py; no cambiarlo):
    configurada()    -> bool
    verificar(token) -> {"sub", "email"} | None | lanza SesionInvalida / SinConexion
    persona_de(sub)  -> int negativo
    router           -> rutas /api/cuenta/... y /api/mis_lugares
"""

import hashlib
import logging
import os
import time
from collections import defaultdict, deque
from datetime import datetime

import boto3
import httpx2
import jwt
from boto3.dynamodb.conditions import Key
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from app import db, herramientas
from app.red import direccion_de

registro = logging.getLogger("vigia.cuentas")
router = APIRouter()

SESION_INVALIDA = "Tu sesión venció o no es válida. Entra otra vez a tu cuenta."
SIN_CUENTAS = "Las cuentas no están activadas en esta instalación de VIGÍA."
SIN_COMPROBAR = "No se pudo comprobar tu sesión en este momento. Intenta de nuevo en un minuto."
SIN_GUARDAR = "No se pudo guardar en este momento. Intenta de nuevo en un minuto."
MUCHOS_PEDIDOS = "Demasiados pedidos seguidos. Espera un minuto."

# Los lugares que se pueden guardar: claves fijas, sin texto libre (así no se guarda nada escrito por la persona)
CLAVES = ("casa", "trabajo", "colegio", "familia", "otro")

PERFIL = "bootcamp"              # perfil de la AWS CLI en las PCs (igual que app/voz.py)
LLAVES_MINUTOS = 60              # cada cuánto se vuelven a pedir las llaves públicas de Cognito
LLAVES_ESPERA_S = 30             # con las llaves recién pedidas no se insiste antes (un token con un "kid" inventado no hace salir a internet cada vez)
MARGEN_RELOJ_S = 60              # diferencia de reloj que se perdona al comprobar las horas del token
PEDIDOS_POR_MINUTO = 60          # por dirección IP, para las rutas de la cuenta


class SesionInvalida(Exception):
    """El token es de nuestro Cognito pero no vale (vencido, firma mala, otro cliente...)."""


class SinConexion(Exception):
    """No se pudieron leer las llaves públicas de Cognito."""


# ----- Configuración -----

def _pool() -> str:
    return (os.getenv("COGNITO_POOL_ID") or "").strip()


def _cliente() -> str:
    return (os.getenv("COGNITO_CLIENT_ID") or "").strip()


def _dominio() -> str:
    """El host de la pantalla de inicio de sesión, sin https:// ni barra final."""
    return (os.getenv("COGNITO_DOMINIO") or "").strip().removeprefix("https://").strip("/")


def region() -> str:
    """La región del grupo de usuarios: es la primera parte de su id (us-east-2_XXXX)."""
    pool = _pool()
    return pool.split("_")[0] if "_" in pool else (os.getenv("AWS_REGION") or "us-east-2")


def configurada() -> bool:
    return bool(_pool() and _cliente() and _dominio())


def emisor() -> str:
    """El "iss" que deben traer los tokens de nuestro grupo de usuarios."""
    return f"https://cognito-idp.{region()}.amazonaws.com/{_pool()}"


# ----- Llaves públicas de Cognito -----

_llaves = {"emisor": "", "hora": 0.0, "por_kid": {}}


def descargar_llaves(url: str) -> dict:
    """Lo único de este archivo que sale a internet para comprobar un token. Las pruebas la reemplazan."""
    respuesta = httpx2.get(url, timeout=5)
    respuesta.raise_for_status()
    return respuesta.json()


def _llave_publica(kid: str):
    """La llave pública con ese "kid". Se guardan 60 minutos; si el kid no está, se piden una vez más
    (Cognito cambia sus llaves de vez en cuando)."""
    ahora = time.time()
    if _llaves["emisor"] != emisor():                       # cambió la configuración: lo guardado no sirve
        _llaves.update(emisor=emisor(), hora=0.0, por_kid={})
    edad = ahora - _llaves["hora"]
    falta = kid not in _llaves["por_kid"]
    if edad > LLAVES_MINUTOS * 60 or (falta and edad > LLAVES_ESPERA_S):
        try:
            datos = descargar_llaves(emisor() + "/.well-known/jwks.json")
            por_kid = {k["kid"]: jwt.PyJWK(k).key for k in datos["keys"] if k.get("kty") == "RSA"}
        except (httpx2.HTTPError, ValueError, KeyError, TypeError, jwt.PyJWTError) as error:
            registro.warning("No se pudieron leer las llaves de Cognito: %s", type(error).__name__)
            if falta:
                raise SinConexion() from error
        else:
            _llaves.update(hora=ahora, por_kid=por_kid)
    if kid not in _llaves["por_kid"]:
        raise SesionInvalida()
    return _llaves["por_kid"][kid]


def verificar(token: str):
    """Comprueba un ID token de Cognito. Devuelve {"sub", "email"}.

    - None: no hay cuentas en esta instalación o el token no es de nuestro Cognito (quien llama puede
      probar si es de Google).
    - SesionInvalida: es nuestro, pero no vale. SinConexion: no se pudieron leer las llaves públicas.
    """
    if not configurada() or not token:
        return None
    try:
        cabecera = jwt.get_unverified_header(token)
        sin_comprobar = jwt.decode(token, options={"verify_signature": False})
    except jwt.PyJWTError:
        return None
    if sin_comprobar.get("iss") != emisor():
        return None
    if cabecera.get("alg") != "RS256" or not cabecera.get("kid"):
        raise SesionInvalida()
    llave = _llave_publica(cabecera["kid"])
    try:
        datos = jwt.decode(token, llave, algorithms=["RS256"], audience=_cliente(), issuer=emisor(),
                           leeway=MARGEN_RELOJ_S, options={"require": ["exp", "iss", "aud", "sub"]})
    except jwt.PyJWTError as error:
        raise SesionInvalida() from error
    if datos.get("token_use") != "id":                      # un access token no sirve: no trae nuestro cliente en "aud"
        raise SesionInvalida()
    return {"sub": str(datos["sub"]), "email": str(datos.get("email") or "")}


def persona_de(sub: str) -> int:
    """El número con el que se guarda a una persona de Cognito. Negativo, como el de Google en
    reportes_web, para no chocar con los chat_id de Telegram; lleva "cognito:" para no chocar con Google."""
    resumen = hashlib.sha256(("cognito:" + sub).encode()).digest()
    return -(int.from_bytes(resumen[:7], "big") + 1)


# ----- Quién pide (para las rutas de este archivo) -----

_pedidos = defaultdict(deque)   # ip -> horas (time.time()) de sus últimos pedidos


def _pasa_el_limite(request: Request) -> bool:
    ahora, pedidos = time.time(), _pedidos[direccion_de(request)]
    while pedidos and pedidos[0] < ahora - 60:
        pedidos.popleft()
    if len(pedidos) >= PEDIDOS_POR_MINUTO:
        return False
    pedidos.append(ahora)
    return True


def persona(request: Request) -> int:
    """La persona que hace el pedido, por su ID token de Cognito (Authorization: Bearer ...).
    Aquí un token de Google suelto no vale: la cuenta es la de Cognito."""
    if not configurada():
        raise HTTPException(503, SIN_CUENTAS)
    if not _pasa_el_limite(request):
        raise HTTPException(429, MUCHOS_PEDIDOS)
    tipo, _, token = (request.headers.get("authorization") or "").partition(" ")
    if tipo.lower() != "bearer" or not token.strip():
        raise HTTPException(401, SESION_INVALIDA)
    try:
        datos = verificar(token.strip())
    except SesionInvalida:
        raise HTTPException(401, SESION_INVALIDA)
    except SinConexion:
        raise HTTPException(503, SIN_COMPROBAR)
    if not datos:
        raise HTTPException(401, SESION_INVALIDA)
    return persona_de(datos["sub"])


# ----- Dónde se guardan los lugares -----

_dynamo = {}   # nombre de la tabla -> Table (se crea una sola vez)


def _tabla():
    """La tabla de DynamoDB de "Mis lugares", o None si no está TABLA_LUGARES (entonces se usa SQLite).
    pk = "P#<persona>", sk = "LUGAR#<clave>". Las pruebas reemplazan esta función por una tabla de mentira."""
    nombre = (os.getenv("TABLA_LUGARES") or "").strip()
    if not nombre:
        return None
    if nombre not in _dynamo:
        # En las PCs, el perfil "bootcamp" si existe; en el servidor, el rol de la instancia
        perfil = None if os.getenv("AWS_PROFILE") else (PERFIL if PERFIL in boto3.Session().available_profiles else None)
        sesion = boto3.Session(profile_name=perfil, region_name=os.getenv("AWS_REGION") or "us-east-2")
        config = Config(connect_timeout=3, read_timeout=5, retries={"total_max_attempts": 2, "mode": "standard"})
        _dynamo[nombre] = sesion.resource("dynamodb", config=config).Table(nombre)
    return _dynamo[nombre]


_SQL_TABLA = """CREATE TABLE IF NOT EXISTS mis_lugares (
    persona INTEGER NOT NULL, clave TEXT NOT NULL, sector_id TEXT NOT NULL, guardado TEXT NOT NULL,
    PRIMARY KEY (persona, clave))"""


def _pk(quien: int) -> str:
    return f"P#{quien}"


def _guardados(quien: int) -> dict:
    """{clave: sector_id} de una persona."""
    tabla = _tabla()
    if tabla is None:
        with db.conexion() as c:
            c.execute(_SQL_TABLA)
            return {f["clave"]: f["sector_id"] for f in c.execute("SELECT clave, sector_id FROM mis_lugares WHERE persona = ?", (quien,))}
    lugares, pedido = {}, {"KeyConditionExpression": Key("pk").eq(_pk(quien)) & Key("sk").begins_with("LUGAR#")}
    while True:
        pagina = tabla.query(**pedido)
        for item in pagina.get("Items", []):
            lugares[str(item["sk"]).removeprefix("LUGAR#")] = str(item.get("sector_id") or "")
        if "LastEvaluatedKey" not in pagina:
            return lugares
        pedido["ExclusiveStartKey"] = pagina["LastEvaluatedKey"]


def _guardar(quien: int, clave: str, sector_id: str) -> None:
    ahora = datetime.now(db.LIMA).isoformat(timespec="seconds")
    tabla = _tabla()
    if tabla is None:
        with db.conexion() as c:
            c.execute(_SQL_TABLA)
            c.execute("INSERT OR REPLACE INTO mis_lugares (persona, clave, sector_id, guardado) VALUES (?, ?, ?, ?)",
                      (quien, clave, sector_id, ahora))
        return
    tabla.put_item(Item={"pk": _pk(quien), "sk": "LUGAR#" + clave, "sector_id": sector_id, "guardado": ahora})


def _quitar(quien: int, claves) -> None:
    tabla = _tabla()
    if tabla is None:
        with db.conexion() as c:
            c.execute(_SQL_TABLA)
            c.executemany("DELETE FROM mis_lugares WHERE persona = ? AND clave = ?", [(quien, k) for k in claves])
        return
    for clave in claves:
        tabla.delete_item(Key={"pk": _pk(quien), "sk": "LUGAR#" + clave})


def _con_la_tabla(funcion, *args):
    """Corre una operación de guardado; si DynamoDB no responde, 503 con un mensaje para el vecino."""
    try:
        return funcion(*args)
    except (BotoCoreError, ClientError) as error:
        codigo = error.response["Error"]["Code"] if isinstance(error, ClientError) else type(error).__name__
        registro.warning("Mis lugares: falló DynamoDB (%s)", codigo)      # sin la persona ni lo que guardó
        raise HTTPException(503, SIN_GUARDAR)


# ----- Rutas -----

class Lugar(BaseModel):
    sector_id: str


def _sector_por_id(sector_id: str):
    """Las propiedades del sector con ese id exacto (S030), o None."""
    return next((p for p, _ in herramientas._sectores() if p["id"] == sector_id), None)


def _lista(quien: int, fecha: str = "") -> dict:
    """Los lugares de la persona, en el orden de CLAVES, con el nivel de alerta de hoy de cada sector.
    El nivel sale de herramientas.alerta (lee data/; no usa Gemini)."""
    guardados = _con_la_tabla(_guardados, quien)
    lugares = []
    for clave in CLAVES:
        sector = _sector_por_id(guardados.get(clave, ""))
        if not sector:                                         # no guardado, o un sector que ya no existe
            continue
        alerta = herramientas.alerta(sector["id"], fecha)
        lugares.append({"clave": clave, "sector_id": sector["id"], "sector": sector["nombre"],
                        "nivel": alerta.get("nivel_alerta") or ""})
    return {"lugares": lugares, "claves": list(CLAVES)}


@router.get("/api/cuenta/config")
def config():
    """Lo que la web necesita para mandar a la pantalla de Cognito. Nada de esto es secreto."""
    if not configurada():
        return {"activa": False, "dominio": "", "cliente": "", "region": ""}
    return {"activa": True, "dominio": _dominio(), "cliente": _cliente(), "region": region()}


@router.get("/api/mis_lugares")
def mis_lugares(fecha: str = "", quien: int = Depends(persona)):
    """Los lugares guardados de quien pide, con el nivel de hoy de cada uno (o del día simulado, con ?fecha=)."""
    return _lista(quien, fecha)


@router.put("/api/mis_lugares/{clave}")
def guardar_lugar(clave: str, lugar: Lugar, fecha: str = "", quien: int = Depends(persona)):
    """Guarda un sector como casa, trabajo, colegio, familia u otro (reemplaza el que hubiera)."""
    if clave not in CLAVES:
        raise HTTPException(404, "Ese lugar no existe. Los que hay: " + ", ".join(CLAVES) + ".")
    sector = _sector_por_id(lugar.sector_id.strip())
    if not sector:
        raise HTTPException(422, "Ese sector no existe en VIGÍA.")
    _con_la_tabla(_guardar, quien, clave, sector["id"])
    return _lista(quien, fecha)


@router.delete("/api/mis_lugares/{clave}")
def quitar_lugar(clave: str, fecha: str = "", quien: int = Depends(persona)):
    if clave not in CLAVES:
        raise HTTPException(404, "Ese lugar no existe. Los que hay: " + ", ".join(CLAVES) + ".")
    _con_la_tabla(_quitar, quien, [clave])
    return _lista(quien, fecha)


@router.delete("/api/cuenta")
def borrar_cuenta(quien: int = Depends(persona)):
    """Borra todo lo que VIGÍA guarda de la persona en "Mis lugares". La cuenta de Cognito (el correo) la
    borra la web justo después, con el permiso de la propia persona (DeleteUser)."""
    guardados = _con_la_tabla(_guardados, quien)
    _con_la_tabla(_quitar, quien, list(guardados))
    return {"ok": True, "borrados": len(guardados)}
