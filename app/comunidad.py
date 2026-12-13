"""Comunidad: los reportes de los vecinos de las últimas 24 horas, como publicaciones que otros pueden confirmar.

Qué muestra: los reportes ACEPTADOS de huaico o inundación (los mismos de "la quebrada avisa", vengan de la web
o de Telegram). La fuente sigue siendo la tabla `reportes` de app/db.py; este archivo agrega lo propio de
Comunidad: la publicación (con su foto, si se guardó) y las confirmaciones de otros vecinos.

    GET  /api/comunidad?sector_id=&fecha=      la lista; no pide sesión (con sesión, marca lo que esa persona confirmó)
    POST /api/comunidad/{id}/confirmar         {"tipo": "lo_veo" | "ya_paso"}; pide sesión; una vez por persona
    GET  /api/comunidad/{id}/foto              {"url"}: enlace temporal (10 minutos) a la foto, o 404

Reglas
- Dos "Yo también lo veo" de personas distintas (y distintas de quien reportó) en 30 minutos → alerta
  comunitaria. La regla, los textos y los cuidados están en avisos.procesar_confirmacion.
- Dos "Ya pasó" de personas distintas → la publicación dice que los vecinos indican que ya pasó. No envía nada.
- Toda publicación lleva "Sin verificar": nadie de VIGÍA ni ninguna autoridad la comprobó.

Dónde se guarda (dos motores, la misma interfaz: publicar, leer, confirmar)
- Con TABLA_COMUNIDAD puesta: esa tabla de DynamoDB. Claves `pk` (texto) y `sk` (texto); `caduca` es la hora
  (segundos) en que DynamoDB borra la fila sola. Todo lo de un reporte vive junto:
      pk = "REP#<id>"   sk = "PUB"                        la publicación
      pk = "REP#<id>"   sk = "CONF#<tipo>#<persona>"      una confirmación ("una vez por persona" = escritura
                                                          con condición: si la fila ya existe, no se repite)
  Se lee con una consulta por `pk` por cada reporte del día; nunca se recorre la tabla entera.
- Sin esa variable: dos tablas propias en la base SQLite de la app (las crea este archivo).

Fotos: con FOTOS_COMUNIDAD=1 y VIGIA_BUCKET, la foto ya reducida y sin metadatos (la misma que ve la IA) se
guarda privada en fotos/<aaaa-mm-dd>/<id>.jpg. El bucket la borra a los 7 días. Solo fotos de reportes aceptados
de huaico o inundación; nunca una captura rechazada.

Privacidad: de quien publica se muestra solo la zona ("Vecino de Pedregal Alto"). La respuesta nunca lleva
coordenadas ni a la persona, y el registro tampoco. De quien confirma se guarda el mismo número sin nombre
que usan los reportes (cuentas.persona_de / reportes_web.persona_de).
"""
import asyncio
import logging
import os
import threading
import time
from collections import defaultdict, deque

import boto3
from boto3.dynamodb.conditions import Attr, Key
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

from app import avisos, cuentas, db, herramientas, reportes_web, telegram, vision, voz
from app.red import direccion_de

router = APIRouter()
registro = logging.getLogger("vigia.comunidad")

HORAS = 24                          # lo que se ve en Comunidad
DIAS_GUARDADO = 7                   # lo que duran la publicación, sus confirmaciones y la foto
SEGUNDOS_ENLACE = 600               # cuánto vale el enlace temporal de una foto
CONFIRMACIONES_PARA_AVISAR = 2      # "Yo también lo veo" de personas distintas (la regla está en app/avisos.py)
YA_PASO_PARA_DECIRLO = 2            # "Ya pasó" de personas distintas
MAX_CONFIRMACIONES_POR_IP = 40      # por hora y por conexión; cada confirmación escribe en la tabla
TIPOS = ("lo_veo", "ya_paso")
ETIQUETA = "Sin verificar"
NOTA = ("Son reportes de vecinos revisados solo por una IA: nadie los ha verificado. "
        "No reemplazan las alertas oficiales. " + avisos.EMERGENCIAS)
NECESITA_CUENTA = "Para confirmar tienes que entrar a tu cuenta."
NO_DISPONIBLE = "Comunidad no está disponible en este momento. Inténtalo otra vez en un minuto. " + avisos.EMERGENCIAS

TABLAS = """
CREATE TABLE IF NOT EXISTS comunidad_publicaciones (
    reporte_id INTEGER PRIMARY KEY, ts REAL NOT NULL, foto TEXT, caduca REAL NOT NULL);
CREATE TABLE IF NOT EXISTS comunidad_confirmaciones (
    reporte_id INTEGER NOT NULL, tipo TEXT NOT NULL, persona INTEGER NOT NULL, ts REAL NOT NULL,
    caduca REAL NOT NULL, PRIMARY KEY (reporte_id, tipo, persona));
"""

_candado = threading.Lock()
_estado = {"tabla": None, "s3": None}
_confirmaciones_por_ip = defaultdict(deque)


class ComunidadNoDisponible(Exception):
    """El almacén (DynamoDB) o el bucket no respondieron."""


# ------------------------------ AWS: la sesión, la tabla y el bucket ------------------------------

def _sesion():
    """Igual que la voz: en las PCs el perfil del equipo (si existe); en el servidor, el rol de la instancia."""
    perfil = None if os.getenv("AWS_PROFILE") else (voz.PERFIL if voz.PERFIL in boto3.Session().available_profiles else None)
    return boto3.Session(profile_name=perfil, region_name=os.getenv("AWS_REGION") or "us-east-2")


def _config():
    # Plazos cortos: si AWS tarda, la página no se queda esperando. s3v4: lo que piden los enlaces temporales
    return Config(connect_timeout=3, read_timeout=8, retries={"total_max_attempts": 2, "mode": "standard"},
                  signature_version="s3v4")


def _tabla():
    """La tabla de DynamoDB (interfaz de recurso: tipos de Python, no {"S": ...}). Se crea una vez."""
    with _candado:
        if _estado["tabla"] is None:
            _estado["tabla"] = _sesion().resource("dynamodb", config=_config()).Table(os.environ["TABLA_COMUNIDAD"].strip())
        return _estado["tabla"]


def _s3():
    with _candado:
        if _estado["s3"] is None:
            _estado["s3"] = _sesion().client("s3", config=_config())
        return _estado["s3"]


def fotos_activas() -> bool:
    return (os.getenv("FOTOS_COMUNIDAD") or "").strip() == "1" and bool(voz._bucket())


# ------------------------------ el almacén: dos motores, la misma interfaz ------------------------------

class EnSQLite:
    """Las tablas propias de Comunidad dentro de la base de la app."""
    _listas = set()                 # bases en las que ya se crearon las tablas

    def _con(self):
        if str(db.RUTA) not in self._listas:
            with db.conexion() as c:
                c.executescript(TABLAS)
            self._listas.add(str(db.RUTA))
        return db.conexion()

    def publicar(self, reporte_id: int, datos: dict) -> bool:
        with self._con() as con:
            con.execute("DELETE FROM comunidad_publicaciones WHERE caduca < ?", (datos["ts"],))
            con.execute("DELETE FROM comunidad_confirmaciones WHERE caduca < ?", (datos["ts"],))
            c = con.execute("INSERT OR IGNORE INTO comunidad_publicaciones (reporte_id, ts, foto, caduca) VALUES (?, ?, ?, ?)",
                            (reporte_id, datos["ts"], datos.get("foto") or "", datos["ts"] + DIAS_GUARDADO * 86400))
            return c.rowcount == 1

    def leer(self, reporte_id: int) -> tuple:
        with self._con() as con:
            p = con.execute("SELECT * FROM comunidad_publicaciones WHERE reporte_id = ?", (reporte_id,)).fetchone()
            filas = con.execute("SELECT tipo, persona, ts FROM comunidad_confirmaciones WHERE reporte_id = ? ORDER BY ts",
                                (reporte_id,)).fetchall()
        return ({"foto": p["foto"] or "", "ts": p["ts"]} if p else None), [dict(f) for f in filas]

    def confirmar(self, reporte_id: int, tipo: str, persona: int, ts: float) -> bool:
        with self._con() as con:
            c = con.execute("INSERT OR IGNORE INTO comunidad_confirmaciones (reporte_id, tipo, persona, ts, caduca) "
                            "VALUES (?, ?, ?, ?, ?)", (reporte_id, tipo, persona, ts, ts + DIAS_GUARDADO * 86400))
            return c.rowcount == 1


class EnDynamo:
    """La tabla de DynamoDB. Un error de AWS sale como ComunidadNoDisponible."""

    def __init__(self, tabla):
        self.tabla = tabla
        self.ya_existe = tabla.meta.client.exceptions.ConditionalCheckFailedException

    def _poner(self, fila: dict) -> bool:
        """Escribe la fila solo si no existía. True = se escribió; False = ya estaba."""
        try:
            self.tabla.put_item(Item={k: v for k, v in fila.items() if v not in (None, "")},
                                ConditionExpression=Attr("pk").not_exists())
            return True
        except self.ya_existe:
            return False
        except (BotoCoreError, ClientError) as e:
            raise ComunidadNoDisponible(type(e).__name__) from e

    def publicar(self, reporte_id: int, datos: dict) -> bool:
        ts = int(datos["ts"])
        return self._poner({"pk": f"REP#{reporte_id}", "sk": "PUB", "reporte_id": reporte_id, "ts": ts,
                            "tipo": datos.get("tipo"), "zona": datos.get("zona"), "quebrada": datos.get("quebrada"),
                            "fecha_simulada": datos.get("fecha_simulada"), "foto": datos.get("foto"),
                            "caduca": ts + DIAS_GUARDADO * 86400})

    def leer(self, reporte_id: int) -> tuple:
        pedido, filas = {"KeyConditionExpression": Key("pk").eq(f"REP#{reporte_id}")}, []
        try:
            while True:
                r = self.tabla.query(**pedido)
                filas += r.get("Items", [])
                if not r.get("LastEvaluatedKey"):
                    break
                pedido["ExclusiveStartKey"] = r["LastEvaluatedKey"]
        except (BotoCoreError, ClientError) as e:
            raise ComunidadNoDisponible(type(e).__name__) from e
        ahora = time.time()             # DynamoDB puede tardar en borrar lo caducado: aquí ya no cuenta
        vivas = [f for f in filas if int(f.get("caduca", ahora + 1)) > ahora]
        publicacion = next(({"foto": f.get("foto") or "", "ts": int(f["ts"])} for f in vivas if f["sk"] == "PUB"), None)
        confirmaciones = sorted(({"tipo": f["tipo"], "persona": int(f["persona"]), "ts": int(f["ts"])}
                                 for f in vivas if f["sk"].startswith("CONF#")), key=lambda c: c["ts"])
        return publicacion, confirmaciones

    def confirmar(self, reporte_id: int, tipo: str, persona: int, ts: float) -> bool:
        return self._poner({"pk": f"REP#{reporte_id}", "sk": f"CONF#{tipo}#{persona}", "tipo": tipo, "persona": persona,
                            "ts": int(ts), "caduca": int(ts) + DIAS_GUARDADO * 86400})


def almacen():
    """DynamoDB si TABLA_COMUNIDAD está puesta; si no, SQLite."""
    if (os.getenv("TABLA_COMUNIDAD") or "").strip():
        try:
            return EnDynamo(_tabla())
        except (BotoCoreError, ClientError) as e:
            raise ComunidadNoDisponible(type(e).__name__) from e
    return EnSQLite()


# ------------------------------ publicar ------------------------------

def _publicable(rep) -> bool:
    return bool(rep) and rep["estado"] == "aceptado" and rep["tipo"] in avisos.PELIGRO


def _datos(rep: dict, foto: str = "") -> dict:
    """Lo que se guarda de una publicación: ni coordenadas ni persona."""
    return {"ts": rep["ts"], "tipo": rep["tipo"], "zona": rep["sector"], "quebrada": rep["quebrada"],
            "fecha_simulada": rep["fecha_simulada"], "foto": foto}


def guardar_foto(reporte_id: int, foto: bytes, creado: str) -> str:
    """Guarda en el bucket la foto reducida y sin metadatos. Devuelve su clave, o "" si no se guardó."""
    clave = f"fotos/{creado[:10]}/{reporte_id}.jpg"
    try:
        _s3().put_object(Bucket=voz._bucket(), Key=clave, Body=vision.preparar_imagen(foto), ContentType="image/jpeg")
    except (ValueError, BotoCoreError, ClientError) as e:
        registro.warning("La foto del reporte %s no se guardó (%s).", reporte_id, type(e).__name__)
        return ""
    return clave


def publicar_reporte(reporte_id: int, foto: bytes = None) -> dict:
    """Publica en Comunidad un reporte recién guardado (y su foto, si esta instalación las guarda).

    Lo llama el reporte web. Los de Telegram se publican solos la primera vez que alguien abre Comunidad
    (publicaciones() publica lo que falte). Nunca lanza: si algo falla, el reporte ya quedó hecho igual.
    Devuelve {"publicado", "foto_guardada"}.
    """
    rep = db.reporte(reporte_id)
    if not _publicable(rep):
        return {"publicado": False, "foto_guardada": False}
    clave = guardar_foto(reporte_id, foto, rep["creado"]) if foto and fotos_activas() else ""
    try:
        publicado = almacen().publicar(reporte_id, _datos(rep, clave))
    except ComunidadNoDisponible as e:
        registro.warning("El reporte %s no se publicó en Comunidad (%s).", reporte_id, e)
        publicado = False
    return {"publicado": publicado, "foto_guardada": bool(clave)}


# ------------------------------ la lista ------------------------------

def _cuenta(confirmaciones: list, tipo: str, sin=None) -> int:
    return len({c["persona"] for c in confirmaciones if c["tipo"] == tipo and c["persona"] != sin})


def publicaciones(sector_id: str = "", fecha: str = "", persona=None, ahora=None) -> dict:
    """Las publicaciones de las últimas 24 h: primero las de la zona elegida (o que bajan hacia ella).

    fecha: "" = las de verdad; "2023-03-13" = solo las hechas en esa simulación.
    persona: quien mira, si tiene sesión: sirve para marcar lo que ya confirmó y cuál reporte es suyo.
    """
    ts, generado = db._hora(ahora)
    con_alerta = {a["reporte_id"] for a in db.alertas_recientes(HORAS, fecha, ahora)
                  if a["nivel"] == avisos.ALERTA_COMUNITARIA and a["origen"] == "reporte"}
    lista, disponible = [], True
    try:
        guardado = almacen()
    except ComunidadNoDisponible:
        guardado, disponible = None, False
    for rep in db.reportes_recientes(HORAS, fecha, True, ahora):
        publicacion, confirmaciones = None, []
        if guardado:
            try:
                publicacion, confirmaciones = guardado.leer(rep["id"])
                if publicacion is None:              # llegó por Telegram o es anterior a Comunidad
                    guardado.publicar(rep["id"], _datos(rep))
                    publicacion = {"foto": "", "ts": rep["ts"]}
            except ComunidadNoDisponible as e:
                registro.warning("Comunidad: no se pudo leer el almacén (%s).", e)
                guardado, disponible = None, False
        lo_veo = _cuenta(confirmaciones, "lo_veo", sin=rep["chat_id"])
        ya_paso = _cuenta(confirmaciones, "ya_paso")
        mias = {c["tipo"] for c in confirmaciones if persona is not None and c["persona"] == persona}
        lista.append({
            "id": rep["id"],
            "tipo": rep["tipo"],                                 # huaico | inundación
            "zona": rep["sector"],                               # se muestra "Vecino de <zona>"; nunca un nombre
            "sector_id": rep["sector_id"],
            "quebrada": rep["quebrada"],
            "creado": rep["creado"],
            "hace_min": max(0, int((ts - rep["ts"]) // 60)),
            "gravedad": rep["gravedad"],
            "descripcion": rep["descripcion"],                   # lo que vio la revisión automática (IA)
            "etiqueta": ETIQUETA,
            "nivel": rep["nivel"],
            "alerta_comunitaria": rep["id"] in con_alerta or rep["nivel"] == avisos.ALERTA_COMUNITARIA,
            "lo_veo": lo_veo,
            "ya_paso": ya_paso,
            "ya_paso_dicho": ya_paso >= YA_PASO_PARA_DECIRLO,
            "es_mio": persona is not None and rep["chat_id"] == persona,
            "yo": {tipo: tipo in mias for tipo in TIPOS},
            "tiene_foto": bool(publicacion and publicacion["foto"]),
            "de_mi_zona": bool(sector_id) and (rep["sector_id"] == sector_id or sector_id in rep["sectores_abajo"]),
        })
    lista.sort(key=lambda p: not p["de_mi_zona"])                # dentro de cada grupo, de la más nueva a la más vieja
    return {
        "publicaciones": lista,
        "de_mi_zona": sum(p["de_mi_zona"] for p in lista),
        "horas": HORAS,
        "se_puede_confirmar": disponible and (cuentas.configurada() or bool(reportes_web.cliente_google())),
        "con_sesion": persona is not None,
        "repeticion": bool(fecha),
        "fecha_simulada": fecha or None,
        "generado": generado,
        "nota": NOTA,
        "aviso_legal": herramientas.AVISO_LEGAL,
    }


async def _persona_si_hay(request: Request):
    """La persona, si el pedido trae una sesión válida; si no trae o no vale, None (la lista se ve igual)."""
    if not request.headers.get("authorization"):
        return None
    try:
        return await reportes_web.persona_del_pedido(request)
    except HTTPException:
        return None


@router.get("/api/comunidad")
async def lista(request: Request, sector_id: str = "", fecha: str = ""):
    """Las publicaciones de las últimas 24 horas. No usa Gemini."""
    if fecha and fecha not in reportes_web.dias_de_repeticion():
        raise HTTPException(400, "Esa fecha no está en la simulación (va del 8 al 21 de marzo de 2023).")
    persona = await _persona_si_hay(request)
    return await asyncio.to_thread(publicaciones, sector_id[:12], fecha, persona)


# ------------------------------ confirmar ------------------------------

class Confirmacion(BaseModel):
    tipo: str


def confirmar_publicacion(reporte_id: int, tipo: str, persona: int, ahora=None) -> dict:
    """Anota la confirmación (una vez por persona) y, si toca, envía la alerta comunitaria por Telegram."""
    ts = db._hora(ahora)[0]
    rep = db.reporte(reporte_id)
    if not _publicable(rep) or rep["ts"] < ts - HORAS * 3600:
        raise HTTPException(404, "Esa publicación ya no está en Comunidad.")
    if tipo == "lo_veo" and rep["chat_id"] == persona:
        raise HTTPException(409, "Ese reporte es tuyo: tiene que confirmarlo otra persona.")
    aviso = {"nivel": avisos.SIN_AVISO, "motivo": None, "alerta_id": None, "avisos": [], "sectores": []}
    avisados = 0
    with _candado_confirmar:                 # de a una: dos confirmaciones a la vez no mandan dos alertas
        try:
            guardado = almacen()
            nueva = guardado.confirmar(reporte_id, tipo, persona, ts)
            confirmaciones = guardado.leer(reporte_id)[1]
        except ComunidadNoDisponible as e:
            registro.warning("Comunidad: no se pudo anotar una confirmación del reporte %s (%s).", reporte_id, e)
            raise HTTPException(503, NO_DISPONIBLE)
        if nueva and tipo == "lo_veo":
            aviso = avisos.procesar_confirmacion(reporte_id, [c for c in confirmaciones if c["tipo"] == "lo_veo"],
                                                 persona, ahora)
            if aviso["avisos"]:
                llegaron = telegram.enviar([{**a, "alerta_id": aviso["alerta_id"]} for a in aviso["avisos"]])
                avisados = llegaron.get(aviso["alerta_id"], 0)
                db.anotar_enviados(aviso["alerta_id"], avisados)
    ya_paso = _cuenta(confirmaciones, "ya_paso")
    registro.info("Comunidad: confirmación '%s' en el reporte %s (%s).", tipo, reporte_id, aviso["nivel"])
    return {
        "ok": True,
        "nueva": nueva,                                  # falso = esa persona ya lo había confirmado
        "tipo": tipo,
        "lo_veo": _cuenta(confirmaciones, "lo_veo", sin=rep["chat_id"]),
        "ya_paso": ya_paso,
        "ya_paso_dicho": ya_paso >= YA_PASO_PARA_DECIRLO,
        "nivel": aviso["nivel"],                         # sin aviso | alerta comunitaria
        "hubo_aviso": aviso["alerta_id"] is not None,    # falso también cuando no se repitió una alerta reciente
        "motivo": aviso["motivo"],
        "sectores": aviso["sectores"],
        "destinatarios": len(aviso["avisos"]),
        "avisados": avisados,
        "repeticion": bool(rep["fecha_simulada"]),
    }


_candado_confirmar = threading.Lock()


@router.post("/api/comunidad/{reporte_id}/confirmar")
async def confirmar(reporte_id: int, datos: Confirmacion, request: Request):
    """"Yo también lo veo" o "Ya pasó". Pide sesión: así cada persona cuenta una sola vez."""
    if datos.tipo not in TIPOS:
        raise HTTPException(422, "El tipo tiene que ser lo_veo o ya_paso.")
    if not (cuentas.configurada() or reportes_web.cliente_google()):
        raise HTTPException(503, "En esta instalación no hay cuentas, así que no se puede confirmar. " + avisos.EMERGENCIAS)
    if not request.headers.get("authorization"):
        raise HTTPException(401, NECESITA_CUENTA)
    persona = await reportes_web.persona_del_pedido(request)
    ahora, hechas = time.time(), _confirmaciones_por_ip[direccion_de(request)]
    while hechas and hechas[0] < ahora - 3600:
        hechas.popleft()
    if len(hechas) >= MAX_CONFIRMACIONES_POR_IP:
        raise HTTPException(429, "Desde esta conexión ya se confirmó muchas veces en la última hora. Espera un poco. "
                                 + avisos.SI_ESTAS_CERCA)
    hechas.append(ahora)
    return await asyncio.to_thread(confirmar_publicacion, reporte_id, datos.tipo, persona)


# ------------------------------ la foto ------------------------------

def enlace_de_foto(reporte_id: int) -> str:
    """Un enlace que vale SEGUNDOS_ENLACE a la foto guardada, o "" si esa publicación no tiene foto."""
    if not fotos_activas() or not _publicable(db.reporte(reporte_id)):
        return ""
    publicacion = almacen().leer(reporte_id)[0]
    if not publicacion or not publicacion["foto"]:
        return ""
    try:
        return _s3().generate_presigned_url("get_object", Params={"Bucket": voz._bucket(), "Key": publicacion["foto"]},
                                            ExpiresIn=SEGUNDOS_ENLACE)
    except (BotoCoreError, ClientError) as e:
        raise ComunidadNoDisponible(type(e).__name__) from e


@router.get("/api/comunidad/{reporte_id}/foto")
async def foto(reporte_id: int):
    try:
        url = await asyncio.to_thread(enlace_de_foto, reporte_id)
    except ComunidadNoDisponible:
        raise HTTPException(503, NO_DISPONIBLE)
    if not url:
        raise HTTPException(404, "Esa publicación no tiene una foto guardada.")
    return {"url": url, "segundos": SEGUNDOS_ENLACE}
