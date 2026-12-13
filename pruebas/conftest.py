"""Lo que vale para todas las pruebas."""
import copy
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest

from app import db, herramientas, voz

# El aviso del SENAMHI y el pronóstico de lluvia cambian cada día y no están en git (cada PC los baja sola,
# app/actualizar.py). Las pruebas usan siempre estas dos copias guardadas el 6 dic 2026, así dan lo mismo
# en cualquier PC y cualquier día. Ojo: pasado un día cuentan como "desactualizados"; la prueba que
# necesite datos frescos tiene que ponerlos ella (como hace "datos" en test_herramientas.py).
DATOS_DEL_DIA = {nombre: json.loads((Path(__file__).parent / "datos" / archivo).read_text(encoding="utf-8"))
                 for nombre, archivo in {"senamhi/aviso_hoy.json": "aviso_hoy.json",
                                         "pronostico.json": "pronostico.json"}.items()}


@pytest.fixture(autouse=True)
def base_de_prueba(tmp_path, monkeypatch):
    """Ninguna prueba toca la base de verdad (vigia.db): cada una usa un archivo temporal vacío."""
    monkeypatch.setattr(db, "RUTA", tmp_path / "prueba.db")


@pytest.fixture(autouse=True)
def datos_del_dia_fijos(monkeypatch):
    """Ninguna prueba lee el aviso ni el pronóstico de verdad de esta PC: usan las copias de pruebas/datos/."""
    de_verdad = herramientas._leer
    monkeypatch.setattr(herramientas, "_leer", lambda nombre: copy.deepcopy(DATOS_DEL_DIA[nombre])
                        if nombre in DATOS_DEL_DIA else de_verdad(nombre))


@pytest.fixture(autouse=True)
def sin_aws(monkeypatch):
    """Ninguna prueba habla con AWS: la voz de Polly no está, salvo que la prueba ponga una de mentira (test_voz.py).

    Tampoco hay tablas de DynamoDB, fotos en S3 ni cuentas de Cognito, aunque el .env de esta PC las tenga
    puestas: Comunidad y Mis lugares usan su almacén de SQLite. La prueba que las necesite las pone ella.
    """
    for variable in ("TABLA_COMUNIDAD", "TABLA_LUGARES", "FOTOS_COMUNIDAD", "COGNITO_POOL_ID", "COGNITO_CLIENT_ID",
                     "COGNITO_DOMINIO"):
        monkeypatch.delenv(variable, raising=False)
    def sin_sesion():
        raise voz.VozNoDisponible("Las pruebas no usan AWS.")
    monkeypatch.setattr(voz, "_clientes", sin_sesion)
    monkeypatch.setattr(voz, "_estado", {"clientes": None, "dia": "", "caracteres": 0, "sin_insistir_hasta": 0.0,
                                         "bucket_avisado": False})


@pytest.fixture
def datos(monkeypatch):
    """Permite cambiar el pronóstico y el aviso de hoy sin tocar los archivos de data/.

    Deja un día tranquilo y con datos frescos: sin aviso del SENAMHI y con 2 mm de lluvia en el distrito.
    """
    original, cambiados = herramientas._leer, {}
    pronostico = copy.deepcopy(original("pronostico.json"))
    ahora = datetime.now(timezone.utc)
    pronostico.update({"desde_utc": ahora.isoformat(), "hasta_utc": (ahora + timedelta(hours=48)).isoformat()})
    pronostico["distrito"] = {"promedio_mm": 1.0, "maximo_mm": 2.0}
    pronostico["alrededores_maximo_mm"] = 3.0
    cambiados["pronostico.json"] = pronostico
    cambiados["senamhi/aviso_hoy.json"] = {"vigente": False, "cubre_lurigancho": False, "fecha_consulta": "hoy",
                                           "nivel": None, "fin": None, "fuente": "SENAMHI", "url": ""}
    monkeypatch.setattr(herramientas, "_leer", lambda nombre: cambiados.get(nombre, original(nombre)))
    return cambiados
