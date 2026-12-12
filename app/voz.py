"""Voz de VIGÍA: convierte un texto en un audio MP3 con Amazon Polly.

Lo usa POST /api/voz, que es lo que llama el botón "Escuchar" de la web.

  - Voz POLLY_VOZ (Lupe, español de EE. UU.) con el motor "standard": en Ohio (us-east-2) no hay voces
    neuronales. Con la página en inglés, POLLY_VOZ_EN (Amy, inglés británico).
  - Cada audio se guarda en el bucket (VIGIA_BUCKET, carpeta audios/) con el hash del texto: el mismo texto no
    se le pide dos veces a Polly. Sin bucket funciona igual, pero sin guardar. Las respuestas a preguntas
    escritas no se guardan (guardar=False): no se repiten y pueden nombrar el lugar por el que alguien preguntó.
  - Si Polly no responde (sin sesión de AWS, sin permiso, sin red, tope del día) se lanza VozNoDisponible y la
    web lee con la voz del navegador, como antes.

Credenciales: en las PCs, la sesión de "aws login" del perfil bootcamp; en el servidor, el rol de la instancia.
Nunca van claves de AWS en .env.
"""
import hashlib
import os
import re
import threading
import time
from datetime import datetime, timezone

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

PERFIL = "bootcamp"           # perfil de la AWS CLI en las PCs del equipo; en el servidor no existe y manda el rol
MOTOR = "standard"
VOCES = {"es": ("POLLY_VOZ", "Lupe"), "en": ("POLLY_VOZ_EN", "Amy")}   # idioma -> (variable de .env, voz si falta)
CARPETA = "audios"
MAX_CARACTERES = 6000         # lo más largo que se lee de una vez (Mi zona completa ronda los 1500)
MAX_POR_PEDIDO = 2800         # Polly acepta hasta 3000 caracteres por pedido: lo más largo va en trozos
TOPE_DIARIO = 200_000         # caracteres nuevos que se piden a Polly por día: unos 0,80 USD como mucho
SEGUNDOS_SIN_INSISTIR = 60    # después de un fallo no se vuelve a intentar enseguida

_candado = threading.Lock()
_estado = {"clientes": None, "dia": "", "caracteres": 0, "sin_insistir_hasta": 0.0, "bucket_avisado": False}


class VozNoDisponible(Exception):
    """Polly no pudo dar el audio. La web sigue con la voz del navegador."""


class TextoNoValido(ValueError):
    """No hay nada que leer o el texto es demasiado largo."""


def limpiar(texto: str) -> str:
    """El texto como se va a leer: sin marcas de formato (**, _, #) y con espacios simples."""
    return re.sub(r"\s+", " ", re.sub(r"[*_#`]", "", texto or "")).strip()


def trozos(texto: str, maximo: int = MAX_POR_PEDIDO) -> list:
    """Parte un texto largo en trozos que Polly acepte, cortando al final de una frase siempre que se pueda."""
    partes, actual = [], ""
    for frase in re.split(r"(?<=[.!?…:;])\s+", texto):
        while len(frase) > maximo:                       # una sola frase larguísima: se corta en un espacio
            corte = frase.rfind(" ", 0, maximo)
            corte = corte if corte > 0 else maximo
            if actual:
                partes.append(actual)
                actual = ""
            partes.append(frase[:corte])
            frase = frase[corte:].strip()
        if actual and len(actual) + 1 + len(frase) > maximo:
            partes.append(actual)
            actual = frase
        else:
            actual = f"{actual} {frase}".strip()
    return partes + ([actual] if actual else [])


def voz_de(idioma: str) -> str:
    variable, por_defecto = VOCES.get(idioma, VOCES["es"])
    return (os.getenv(variable) or "").strip() or por_defecto


def clave_de(texto: str, voz: str) -> str:
    """Dónde se guarda el audio de un texto: audios/<voz>/<hash del texto>.mp3"""
    return f"{CARPETA}/{voz}/{hashlib.sha256(texto.encode('utf-8')).hexdigest()}.mp3"


def _bucket() -> str:
    bucket = (os.getenv("VIGIA_BUCKET") or "").strip()
    return "" if bucket in ("", "vigia-0000") else bucket      # vigia-0000 es el valor de ejemplo de .env.example


def _clientes():
    """Los clientes de Polly y de S3. Se crean una vez y se comparten (son seguros entre hilos)."""
    with _candado:
        if _estado["clientes"] is None:
            # En las PCs el perfil "default" puede ser de otro proyecto: se usa siempre el del equipo.
            perfil = None if os.getenv("AWS_PROFILE") else (PERFIL if PERFIL in boto3.Session().available_profiles else None)
            sesion = boto3.Session(profile_name=perfil, region_name=os.getenv("AWS_REGION") or "us-east-2")
            # Plazos cortos: si Polly tarda, la web no se queda esperando y lee con la voz del navegador.
            config = Config(connect_timeout=3, read_timeout=10, retries={"total_max_attempts": 2, "mode": "standard"})
            _estado["clientes"] = (sesion.client("polly", config=config), sesion.client("s3", config=config))
        return _estado["clientes"]


def _avisar_del_bucket(error: Exception):
    """Una sola línea en el registro (sin el texto leído) si el bucket no deja leer o guardar."""
    if not _estado["bucket_avisado"]:
        _estado["bucket_avisado"] = True
        print(f"[voz] el bucket no respondió ({type(error).__name__}): se sigue sin guardar los audios", flush=True)


def _guardado(s3, bucket: str, clave: str):
    """El audio que ya está en el bucket, o None si todavía no existe (o el bucket no responde)."""
    try:
        with s3.get_object(Bucket=bucket, Key=clave)["Body"] as cuerpo:
            return cuerpo.read()
    except s3.exceptions.NoSuchKey:
        return None
    except (BotoCoreError, ClientError) as error:
        _avisar_del_bucket(error)       # se sigue: Polly puede responder aunque el bucket no
        return None


def _guardar(s3, bucket: str, clave: str, mp3: bytes):
    try:
        s3.put_object(Bucket=bucket, Key=clave, Body=mp3, ContentType="audio/mpeg")
    except (BotoCoreError, ClientError) as error:
        _avisar_del_bucket(error)       # el audio ya está hecho: se entrega igual


def _contar(caracteres: int):
    """Tope de gasto: suma los caracteres nuevos del día y corta si se pasa de TOPE_DIARIO."""
    hoy = datetime.now(timezone.utc).date().isoformat()
    with _candado:
        if _estado["dia"] != hoy:
            _estado.update(dia=hoy, caracteres=0)
        if _estado["caracteres"] + caracteres > TOPE_DIARIO:
            raise VozNoDisponible("Se alcanzó el tope de voz de hoy.")
        _estado["caracteres"] += caracteres


def audio(texto: str, idioma: str = "es", guardar: bool = True) -> bytes:
    """El MP3 de un texto leído por Polly. Lanza TextoNoValido o VozNoDisponible."""
    texto = limpiar(texto)
    if not texto:
        raise TextoNoValido("No hay texto para leer.")
    if len(texto) > MAX_CARACTERES:
        raise TextoNoValido(f"El texto es muy largo para leerlo de una vez (máximo {MAX_CARACTERES} caracteres).")
    if time.time() < _estado["sin_insistir_hasta"]:
        raise VozNoDisponible("Polly falló hace un momento.")

    voz = voz_de(idioma)
    bucket = _bucket() if guardar else ""
    clave = clave_de(texto, voz)
    try:
        polly, s3 = _clientes()
        if bucket and (mp3 := _guardado(s3, bucket, clave)):
            return mp3
        _contar(len(texto))
        partes = []
        for trozo in trozos(texto):
            respuesta = polly.synthesize_speech(Engine=MOTOR, VoiceId=voz, OutputFormat="mp3", Text=trozo)
            with respuesta["AudioStream"] as flujo:
                partes.append(flujo.read())
        mp3 = b"".join(partes)          # los MP3 se pueden pegar uno tras otro
    except (BotoCoreError, ClientError) as error:
        _estado["sin_insistir_hasta"] = time.time() + SEGUNDOS_SIN_INSISTIR
        print(f"[voz] Polly no respondió ({type(error).__name__})", flush=True)     # sin el texto: puede traer un lugar
        raise VozNoDisponible("Polly no respondió.") from error
    if bucket:
        _guardar(s3, bucket, clave, mp3)
    return mp3
