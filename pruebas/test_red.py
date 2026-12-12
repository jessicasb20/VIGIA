"""Pruebas de app/red.py: la dirección IP que cuenta para los límites por persona."""
from fastapi.testclient import TestClient

from app import main, voz


def test_en_la_pc_cuenta_la_conexion_y_no_lo_que_diga_la_cabecera(monkeypatch):
    monkeypatch.delenv("VIGIA_TRAS_CLOUDFRONT", raising=False)
    monkeypatch.setattr(voz, "audio", lambda *a: b"mp3")
    main._pedidos_voz.clear()
    cliente = TestClient(main.app)
    for n in range(main.VOZ_MAX_POR_MINUTO):
        assert cliente.post("/api/voz", json={"texto": "Hola."}, headers={"X-Forwarded-For": f"10.0.0.{n}"}).status_code == 200
    assert cliente.post("/api/voz", json={"texto": "Hola."}, headers={"X-Forwarded-For": "10.9.9.9"}).status_code == 429


def test_tras_cloudfront_cuenta_la_ultima_direccion_que_es_la_que_pone_cloudfront(monkeypatch):
    monkeypatch.setenv("VIGIA_TRAS_CLOUDFRONT", "1")
    monkeypatch.setattr(voz, "audio", lambda *a: b"mp3")
    main._pedidos_voz.clear()
    cliente = TestClient(main.app)
    pedir = lambda cabecera: cliente.post("/api/voz", json={"texto": "Hola."}, headers={"X-Forwarded-For": cabecera}).status_code
    # La misma persona (190.1.1.1) inventando direcciones delante: sigue siendo una sola para el límite
    for n in range(main.VOZ_MAX_POR_MINUTO):
        assert pedir(f"10.0.0.{n}, 190.1.1.1") == 200
    assert pedir("8.8.8.8, 190.1.1.1") == 429
    assert pedir("190.1.1.1, 190.2.2.2") == 200          # otra persona sí entra
    assert list(main._pedidos_voz) == ["190.1.1.1", "190.2.2.2"]
