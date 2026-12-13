"""Pruebas de "Prepárate en 5 pasos" y de la bienvenida (web/prepara.js): lo que se puede comprobar leyendo los
archivos y llamando al API. No usan internet. Cómo se ve y cómo se recorre se revisa con Playwright (CLAUDE.md).

Lo que vigilan: que la vista exista y se llegue a ella, que NO use Gemini (así nunca se queda sin cuota), que
el plan familiar salga de los textos oficiales, que lo escrito en el plan no salga del navegador y que las frases sean cortas.
"""
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import main

WEB = Path(__file__).resolve().parent.parent / "web"
CODIGO = (WEB / "prepara.js").read_text(encoding="utf-8")
CADENA = r'"((?:[^"\\]|\\.)*)"'


@pytest.fixture
def cliente(monkeypatch):
    monkeypatch.setattr(main.actualizar, "en_segundo_plano", lambda: False)
    monkeypatch.setattr(main.telegram, "nombre_del_bot", lambda: "vigia_de_prueba_bot")
    return TestClient(main.app)


def textos_en_espanol() -> list:
    """Las claves del diccionario de prepara.js: todo lo que la persona lee en los 5 pasos y en la bienvenida."""
    diccionario = CODIGO[CODIGO.index('VIGIA.traducciones("en", {'):CODIGO.index("});")]
    return [m.replace('\\"', '"') for m in re.findall(r"^\s*" + CADENA + r"\s*:", diccionario, re.M)]


def test_la_vista_existe_y_se_llega_por_su_enlace(cliente):
    pagina = cliente.get("/").text
    assert 'id="vista-preparate"' in pagina and 'id="preparate"' in pagina
    assert '"#preparate": "preparate"' in pagina              # se puede entrar directo con el enlace
    assert '"preparate"' in pagina[pagina.index("const VISTAS = ["):pagina.index("]", pagina.index("const VISTAS = ["))]
    # Tiene su pestaña en la navegación, y además se llega desde Mi zona (la tarjeta) y desde la bienvenida
    assert '<button type="button" data-vista="preparate">' in pagina
    zona = (WEB / "zona.js").read_text(encoding="utf-8")
    assert 'id="zona-preparacion"' in zona and "vigia:zona-pintada" in zona
    assert "vigia:zona-pintada" in CODIGO and "window.PREPARA" in CODIGO


def test_los_cinco_pasos_estan_y_en_orden():
    nombres = re.findall(r"\{ n: (\d), nombre: t\(" + CADENA, CODIGO)
    assert nombres == [("1", "Elige tu zona"), ("2", "Entiende tu nivel"), ("3", "Arma tu plan familiar"),
                       ("4", "Activa los avisos"), ("5", "Aprende a reportar")]
    for texto in ("{n} de {total} pasos listos", "Tu preparación está completa", "Enviar mi plan por WhatsApp",
                  "Volver a Mi zona", "Tu preparación: {n} de {total}"):
        assert f't("{texto}"' in CODIGO, texto
    assert "botonOir(" in CODIGO                                 # cada paso tiene "Escuchar"
    assert "REPORTAR.practicar(" in CODIGO                       # el paso 5 es la práctica de web/reportar.js


def test_no_usa_gemini_ni_envia_nada_al_servidor():
    """Los 5 pasos solo LEEN datos que ya están (Mi zona, textos oficiales, el enlace de Telegram)."""
    assert "/api/chat" not in CODIGO and "/api/reportar" not in CODIGO and "/api/voz" not in CODIGO
    pedidos = set(re.findall(r"/api/[a-z_/]+", CODIGO))
    assert pedidos == {"/api/mi_zona", "/api/que_hacer", "/api/config", "/api/telegram/qr"}, pedidos    # /api/config lo pide inicio.js
    assert "POST" not in CODIGO and "method:" not in CODIGO
    # El plan sale del celular por WhatsApp; lo guardado es solo de este navegador
    assert "https://wa.me/?text=" in CODIGO and 'CLAVE = "vigia_preparacion"' in CODIGO


def test_lo_escrito_en_el_plan_no_sale_del_navegador():
    """El plan deja escribir nombres, un lugar y un teléfono. Es opcional y se queda en el navegador:
    no va al servidor ni a Gemini, "Escuchar" lo salta (la voz es de Polly) y solo viaja por WhatsApp."""
    # Los únicos campos de texto son los del plan (y el buscador de zona, que es de zona.js)
    campos = re.findall(r"<input[^>]*>", CODIGO, re.S)
    assert len(campos) == 1 and 'data-campo="${l.campo}"' in campos[0] and 'autocomplete="off"' in campos[0], campos
    assert "<textarea" not in CODIGO and "prompt(" not in CODIGO
    # Lo que se lee en voz alta quita lo escrito antes de armar el texto
    lee = CODIGO.split("function textoDe(cuerpo) {")[1].split("\n  }")[0]
    assert 'copia.querySelectorAll(".prep-campo input").forEach(x => x.replaceWith("…"))' in lee
    # Vacío, sale como la línea en blanco de siempre
    assert 'BLANCO = "______"' in CODIGO and '|| BLANCO}' in CODIGO
    assert "Lo que escribes se guarda solo en este navegador: VIGÍA no lo recibe." in CODIGO
    # Se puede borrar de un toque
    assert 'id="prep-borrar"' in CODIGO and "p.escrito = {}" in CODIGO


def test_los_textos_respetan_las_reglas_del_proyecto():
    textos = textos_en_espanol()
    assert len(textos) > 100
    for texto in textos:
        bajo = texto.lower()
        assert not re.search(r"\bevac[uú]a\b", bajo), texto            # nunca "evacúa"
        assert "alarma" not in bajo or "no da alarmas" in bajo, texto     # VIGÍA nunca emite una alarma
        assert not re.search(r"\b(es|lugar|zona|sitio|punto) seguro\b", bajo), texto
        assert "minutos" not in bajo and "%" not in texto, texto          # ni tiempos de llegada ni porcentajes
        # Frases de menos de 20 palabras
        for frase in re.split(r"(?<=[.!?:])\s+", texto):
            assert len(frase.split()) <= 20, frase


def test_el_plan_sale_de_los_textos_oficiales(cliente):
    """Lo que prepara.js pide para armar el plan: el paso de los puntos de reunión, lo de la alerta y la mochila."""
    for peligro in ("huaico", "inundación"):
        antes = cliente.get("/api/que_hacer", params={"nivel": "preparate", "peligro": peligro}).json()
        assert antes["hay_dato"] and any(re.search(r"puntos? de reuni[oó]n", paso, re.I) for paso in antes["recomendaciones"][0]["pasos"])
        assert antes["mochila"] and antes["mochila_detalle"]["lista_completa_en"].startswith("https://www.gob.pe/")
        # La lista para marcar es la del tríptico del INDECI: 27 artículos indispensables en 7 grupos
        lista = antes["mochila_detalle"]["lista"]
        assert [g["grupo"] for g in lista["indispensables"]] == ["Higiene", "Botiquín", "Abrigo", "Alimentos No Perecibles",
                                                                "Dinero", "Comunicación", "Diversos"]
        assert sum(len(g["articulos"]) for g in lista["indispensables"]) == 27
        assert lista["url"].startswith("https://www.gob.pe/") and "INDECI" in lista["fuente"]
        alerta = cliente.get("/api/que_hacer", params={"nivel": "alerta", "peligro": peligro}).json()
        assert alerta["hay_dato"] and len(alerta["recomendaciones"][0]["pasos"]) >= 3 and alerta["url"].startswith("https://www.gob.pe/")
    zona = cliente.get("/api/mi_zona", params={"sector_id": "Pedregal Alto"}).json()
    assert zona["encontrado"] and len(zona["niveles_posibles"]) == 4         # el paso 2 explica los cuatro niveles
    assert zona["cadena"]["nivel_por_riesgo"][zona["cadena"]["nivel_de_riesgo"]] in zona["niveles_posibles"]
    assert {x["numero"] for x in zona["telefonos"]} >= {"115", "116", "105"}


def test_la_bienvenida_sale_solo_la_primera_vez_y_lleva_a_los_pasos():
    assert 'VIGIA.leer("vigia_bienvenida")' in CODIGO and 'VIGIA.guardar("vigia_bienvenida", 1)' in CODIGO
    assert "showModal()" in CODIGO and "VIGIA.cambiarIdioma(" in CODIGO      # selector de idioma
    assert 't("Empezar")' in CODIGO and "window.YAKU.abrir()" in CODIGO     # y el enlace a la simulación


def test_quien_llega_con_un_enlace_ve_un_saludo_corto_y_no_una_ventana():
    """Con ?sector= la ventana de bienvenida no tapa la zona: sale un saludo arriba de Mi zona, una sola vez.
    Y al volver de la página de inicio de sesión (?code=) no sale ninguna de las dos."""
    ventana = CODIGO.split("function bienvenida() {")[1].split("showModal()")[0]
    assert 'pedido.has("sector") || pedido.has("code") || window.CUENTA?.volviendo' in ventana
    saludo = CODIGO.split("function saludo() {")[1].split("\n  }")[0]
    assert 'VIGIA.leer("vigia_bienvenida")' in saludo and 'VIGIA.guardar("vigia_bienvenida", 1)' in saludo
    assert "conVentana" in saludo and 'has("code")' in saludo and "showModal" not in saludo
    assert 'document.addEventListener("vigia:zona-pintada", () => { pintarTarjeta(); saludo(); });' in CODIGO
