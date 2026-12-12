"""Pruebas de la voz con Polly (app/voz.py y POST /api/voz). No usan AWS: Polly y el bucket son de mentira."""
import io
from types import SimpleNamespace

import pytest
from botocore.exceptions import ClientError, EndpointConnectionError, NoCredentialsError
from fastapi.testclient import TestClient

from app import main, voz

WEB = main.WEB


class NoSuchKey(ClientError):
    pass


class PollyFalso:
    def __init__(self):
        self.pedidos, self.falla = [], None

    def synthesize_speech(self, **pedido):
        self.pedidos.append(pedido)
        if self.falla:
            raise self.falla
        return {"AudioStream": io.BytesIO(f"<mp3 {len(self.pedidos)}>".encode())}


class BucketFalso:
    exceptions = SimpleNamespace(NoSuchKey=NoSuchKey)

    def __init__(self):
        self.objetos, self.tipos, self.falla = {}, {}, None

    def get_object(self, Bucket, Key):
        if self.falla:
            raise self.falla
        if (Bucket, Key) not in self.objetos:
            raise NoSuchKey({"Error": {"Code": "NoSuchKey", "Message": "no existe"}}, "GetObject")
        return {"Body": io.BytesIO(self.objetos[(Bucket, Key)])}

    def put_object(self, Bucket, Key, Body, ContentType):
        if self.falla:
            raise self.falla
        self.objetos[(Bucket, Key)], self.tipos[Key] = Body, ContentType


@pytest.fixture
def aws(monkeypatch):
    """Polly y el bucket de mentira, con VIGIA_BUCKET puesto."""
    falso = SimpleNamespace(polly=PollyFalso(), s3=BucketFalso())
    monkeypatch.setattr(voz, "_clientes", lambda: (falso.polly, falso.s3))
    monkeypatch.setenv("VIGIA_BUCKET", "vigia-prueba")
    monkeypatch.delenv("POLLY_VOZ", raising=False)
    monkeypatch.delenv("POLLY_VOZ_EN", raising=False)
    return falso


@pytest.fixture
def cliente():
    main._pedidos_voz.clear()
    return TestClient(main.app)


SIN_PERMISO = ClientError({"Error": {"Code": "AccessDenied", "Message": "no"}}, "GetObject")


# ------------------------------ app/voz.py ------------------------------

def test_el_audio_sale_de_polly_con_la_voz_lupe_y_se_guarda_en_el_bucket(aws):
    mp3 = voz.audio("Tu zona está en **alerta**.\n\nTen lista tu mochila.")
    assert mp3 == b"<mp3 1>"
    pedido = aws.polly.pedidos[0]
    assert pedido == {"Engine": "standard", "VoiceId": "Lupe", "OutputFormat": "mp3",
                      "Text": "Tu zona está en alerta. Ten lista tu mochila."}      # sin ** ni saltos de línea
    (bucket, clave), = aws.s3.objetos
    assert bucket == "vigia-prueba" and clave == voz.clave_de("Tu zona está en alerta. Ten lista tu mochila.", "Lupe")
    assert clave.startswith("audios/Lupe/") and clave.endswith(".mp3") and len(clave) == len("audios/Lupe/") + 64 + 4
    assert aws.s3.tipos[clave] == "audio/mpeg"


def test_el_mismo_texto_no_se_le_pide_dos_veces_a_polly(aws):
    primero = voz.audio("Tu zona está en alerta.")
    segundo = voz.audio("  Tu zona   está en alerta. ")        # los espacios de más no cambian el texto
    assert primero == segundo and len(aws.polly.pedidos) == 1


def test_en_ingles_lee_otra_voz_y_se_guarda_aparte(aws, monkeypatch):
    voz.audio("Your area is on alert.", "en")
    assert aws.polly.pedidos[0]["VoiceId"] == "Amy"
    voz.audio("Your area is on alert.", "es")                   # mismo texto, otra voz: otro audio
    assert len(aws.polly.pedidos) == 2 and {clave.split("/")[1] for _, clave in aws.s3.objetos} == {"Amy", "Lupe"}
    monkeypatch.setenv("POLLY_VOZ", "Penelope")
    monkeypatch.setenv("POLLY_VOZ_EN", "Emma")
    assert (voz.voz_de("es"), voz.voz_de("en"), voz.voz_de("qu")) == ("Penelope", "Emma", "Penelope")


def test_la_respuesta_a_una_pregunta_escrita_no_se_guarda(aws):
    assert voz.audio("En Pedregal Alto el nivel es alerta.", guardar=False) == b"<mp3 1>"
    assert aws.s3.objetos == {}
    voz.audio("En Pedregal Alto el nivel es alerta.", guardar=False)
    assert len(aws.polly.pedidos) == 2                          # tampoco se busca en el bucket


def test_sin_bucket_funciona_pero_no_guarda(aws, monkeypatch):
    for valor in ("", "vigia-0000"):                            # vacío o el valor de ejemplo de .env.example
        monkeypatch.setenv("VIGIA_BUCKET", valor)
        assert voz.audio("Tu zona está en alerta.").startswith(b"<mp3")
    assert aws.s3.objetos == {} and len(aws.polly.pedidos) == 2


def test_un_texto_largo_va_a_polly_en_trozos_y_vuelve_en_un_solo_audio(aws):
    texto = " ".join(f"Esta es la frase número {n} de la lectura." for n in range(120))
    assert voz.MAX_POR_PEDIDO < len(texto) < voz.MAX_CARACTERES
    mp3 = voz.audio(texto)
    enviados = [p["Text"] for p in aws.polly.pedidos]
    assert len(enviados) > 1 and all(len(t) <= voz.MAX_POR_PEDIDO for t in enviados)
    assert " ".join(enviados) == texto                          # no se pierde ni se repite nada
    assert all(t.endswith(".") for t in enviados)               # se corta al final de una frase
    assert mp3 == b"".join(f"<mp3 {n}>".encode() for n in range(1, len(enviados) + 1))
    assert len(aws.s3.objetos) == 1                             # se guarda entero, una vez


def test_los_trozos_cortan_en_un_espacio_si_una_frase_no_cabe():
    partes = voz.trozos("palabra " * 50, 60)
    assert all(len(p) <= 60 for p in partes) and " ".join(partes) == ("palabra " * 50).strip()
    assert voz.trozos("Hola. Chau.", 100) == ["Hola. Chau."]
    assert voz.trozos("x" * 25, 10) == ["x" * 10, "x" * 10, "x" * 5]     # sin espacios: se corta donde toca


@pytest.mark.parametrize("texto", ["", "   ", "**", "\n#\n"])
def test_sin_texto_no_hay_nada_que_leer(aws, texto):
    with pytest.raises(voz.TextoNoValido):
        voz.audio(texto)
    assert aws.polly.pedidos == []


def test_un_texto_demasiado_largo_no_se_manda(aws):
    with pytest.raises(voz.TextoNoValido, match="largo"):
        voz.audio("a" * (voz.MAX_CARACTERES + 1))
    assert aws.polly.pedidos == []


@pytest.mark.parametrize("falla", [NoCredentialsError(), EndpointConnectionError(endpoint_url="https://polly"),
                                   ClientError({"Error": {"Code": "AccessDeniedException", "Message": "no"}}, "SynthesizeSpeech")])
def test_si_polly_falla_se_avisa_y_no_se_insiste_enseguida(aws, falla, capsys):
    aws.polly.falla = falla
    with pytest.raises(voz.VozNoDisponible):
        voz.audio("Tu zona está en alerta en Pedregal.")
    assert "Pedregal" not in capsys.readouterr().out            # el registro no lleva el texto leído
    aws.polly.falla = None
    with pytest.raises(voz.VozNoDisponible):                    # dentro del minuto ni se intenta
        voz.audio("Otro texto.")
    assert len(aws.polly.pedidos) == 1 and aws.s3.objetos == {}
    voz._estado["sin_insistir_hasta"] = 0                       # pasado el minuto, vuelve a funcionar
    assert voz.audio("Otro texto.") == b"<mp3 2>"


def test_si_el_bucket_falla_la_voz_sigue_sin_guardar(aws, capsys):
    aws.s3.falla = SIN_PERMISO
    assert voz.audio("Tu zona está en alerta.") == b"<mp3 1>"
    assert voz.audio("Tu zona está en alerta.") == b"<mp3 2>"   # sin caché, se vuelve a pedir
    assert capsys.readouterr().out.count("[voz] el bucket no respondió") == 1      # se avisa una sola vez


def test_el_tope_diario_corta_el_gasto(aws, monkeypatch):
    monkeypatch.setattr(voz, "TOPE_DIARIO", 30)
    voz.audio("Veinte letras justas")                           # 20 caracteres
    with pytest.raises(voz.VozNoDisponible, match="tope"):
        voz.audio("Otras veinte letras!")
    assert len(aws.polly.pedidos) == 1
    assert voz.audio("Veinte letras justas") == b"<mp3 1>"      # lo ya guardado se sigue oyendo: no gasta
    voz._estado["dia"] = "2020-01-01"                           # al día siguiente el tope empieza de cero
    assert voz.audio("Otras veinte letras!") == b"<mp3 2>"


def test_sin_sesion_de_aws_las_pruebas_no_llaman_a_polly():
    """conftest.py deja la voz sin AWS: ninguna prueba gasta Polly ni necesita la sesión."""
    with pytest.raises(voz.VozNoDisponible):
        voz.audio("Hola")


# ------------------------------ POST /api/voz ------------------------------

def test_api_voz_devuelve_un_mp3(aws, cliente):
    r = cliente.post("/api/voz", json={"texto": "Tu zona está en alerta."})
    assert r.status_code == 200 and r.headers["content-type"] == "audio/mpeg" and r.content == b"<mp3 1>"
    assert r.headers["cache-control"] == "no-store"
    r = cliente.post("/api/voz", json={"texto": "Your area is on alert.", "idioma": "en", "guardar": False})
    assert r.status_code == 200 and aws.polly.pedidos[1]["VoiceId"] == "Amy" and len(aws.s3.objetos) == 1


def test_api_voz_sin_polly_responde_503_para_que_lea_el_navegador(aws, cliente):
    aws.polly.falla = NoCredentialsError()
    r = cliente.post("/api/voz", json={"texto": "Tu zona está en alerta."})
    assert r.status_code == 503 and "navegador" in r.json()["detail"]


def test_api_voz_rechaza_lo_que_no_se_puede_leer(aws, cliente):
    assert cliente.post("/api/voz", json={"texto": ""}).status_code == 422
    assert cliente.post("/api/voz", json={"texto": "**"}).status_code == 422
    assert cliente.post("/api/voz", json={"texto": "Hola", "idioma": "fr"}).status_code == 422
    assert cliente.post("/api/voz", json={"texto": "a" * (voz.MAX_CARACTERES + 1)}).status_code == 413
    assert cliente.post("/api/voz", json={"texto": "a" * 12001}).status_code == 422
    assert aws.polly.pedidos == []


def test_api_voz_tiene_limite_por_minuto(aws, cliente):
    for _ in range(main.VOZ_MAX_POR_MINUTO):
        assert cliente.post("/api/voz", json={"texto": "Hola."}).status_code == 200
    assert cliente.post("/api/voz", json={"texto": "Hola."}).status_code == 429
    assert len(aws.polly.pedidos) == 1                          # y el texto repetido salió del bucket


# ------------------------------ la web ------------------------------

def test_escuchar_pide_la_voz_a_polly_y_si_falla_lee_el_navegador():
    comun = (WEB / "comun.js").read_text(encoding="utf-8")
    assert '"/api/voz"' in comun and "speechSynthesis.speak" in comun and "conElNavegador" in comun
    assert f"const VOZ_MAX = {voz.MAX_CARACTERES};" in comun    # el mismo tope en la web y en el servidor
    pagina = (WEB / "index.html").read_text(encoding="utf-8")
    assert "guardarAudio: false" in pagina                      # la respuesta escrita no se guarda en el bucket
