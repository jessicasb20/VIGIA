"""Pruebas de la web: que las páginas y sus archivos se sirvan, que ningún texto se quede sin inglés y que
los datos que piden "Hoy", la ficha del sector y "Cómo funciona la IA" salgan bien. No usan internet.
(Los datos de "Mi zona" se prueban en test_mi_zona.py.)

La web no tiene compilación ni pruebas en el navegador dentro de pytest: cómo se ve se revisa con Playwright
(receta en CLAUDE.md). Aquí se prueba lo que se puede comprobar leyendo los archivos y llamando al API.
"""
import re
import shutil
import subprocess
from html.parser import HTMLParser
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import main

WEB = Path(__file__).resolve().parent.parent / "web"
CADENA = r'"((?:[^"\\]|\\.)*)"'


@pytest.fixture
def cliente(monkeypatch):
    """El API de verdad, pero sin bajar datos de internet ni preguntarle a Telegram el nombre del bot."""
    monkeypatch.setattr(main.actualizar, "en_segundo_plano", lambda: False)
    monkeypatch.setattr(main.telegram, "nombre_del_bot", lambda: "vigia_de_prueba_bot")
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    return TestClient(main.app)


# ------------------------------ textos en inglés ------------------------------

class Marcados(HTMLParser):
    """Junta los textos fijos del HTML que se traducen: los de data-t y los atributos de data-t-attr."""
    VACIOS = {"input", "img", "br", "meta", "link", "hr"}

    def __init__(self):
        super().__init__()
        self.textos, self.abiertos = [], []

    def handle_starttag(self, etiqueta, atributos):
        a = dict(atributos)
        if "data-t-attr" in a:
            self.textos += [a[nombre] for nombre in a["data-t-attr"].split() if a.get(nombre)]
        if etiqueta not in self.VACIOS:
            self.abiertos.append([etiqueta, "data-t" in a, ""])

    def handle_endtag(self, etiqueta):
        while self.abiertos:
            nombre, marcado, texto = self.abiertos.pop()
            if marcado:
                self.textos.append(re.sub(r"\s+", " ", texto).strip())
            if nombre == etiqueta:
                break

    def handle_data(self, datos):
        for abierto in self.abiertos:
            abierto[2] += datos


def textos_de_js(codigo: str) -> list:
    """Los textos que el código pasa por t("...") o t(`...`)."""
    return ([m.replace('\\"', '"') for m in re.findall(r"(?<![\w.])t\(\s*" + CADENA, codigo)]
            + re.findall(r"(?<![\w.])t\(\s*`([^`$]*)`", codigo))


def textos_usados(archivo: str) -> list:
    contenido = (WEB / archivo).read_text(encoding="utf-8")
    if not archivo.endswith(".html"):
        return textos_de_js(contenido)
    lector = Marcados()
    lector.feed(re.sub(r"<script\b.*?</script>", "", contenido, flags=re.S))
    return lector.textos + textos_de_js("\n".join(re.findall(r"<script>(.*?)</script>", contenido, re.S)))


def textos_con_ingles() -> set:
    """Las claves de los diccionarios VIGIA.traducciones("en", {...}): el de web/textos-en.js y los que traen
    dentro web/reportar.js, web/prepara.js y web/yaku.js."""
    claves = set()
    for archivo in ("textos-en.js", "reportar.js", "prepara.js", "yaku.js", "cuenta.js", "comunidad.js"):
        codigo = (WEB / archivo).read_text(encoding="utf-8")
        claves |= {m.replace('\\"', '"') for m in re.findall(r"^\s*" + CADENA + r"\s*:", codigo, re.M)}
    return claves


def test_ningun_texto_de_la_pagina_principal_se_queda_sin_ingles():
    con_ingles = textos_con_ingles()
    faltan = {texto: archivo for archivo in ("index.html", "inicio.js", "reportar.js", "zona.js", "copiloto.js", "prepara.js", "yaku.js", "cuenta.js", "comunidad.js")
              for texto in textos_usados(archivo) if texto and texto != "…" and texto not in con_ingles}
    assert not faltan, f"Agrega estos textos a web/textos-en.js (o al diccionario del propio archivo): {faltan}"
    assert len(con_ingles) > 400                       # si baja mucho, la prueba dejó de leer los diccionarios


def test_como_funciona_trae_cada_parrafo_en_los_dos_idiomas():
    pagina = (WEB / "como-funciona.html").read_text(encoding="utf-8")
    cuerpo = re.sub(r"<script\b.*?</script>", "", pagina[pagina.index("<body"):], flags=re.S)
    en_es, en_en = len(re.findall(r'\blang="es"', cuerpo)), len(re.findall(r'\blang="en"', cuerpo))
    assert en_es > 100 and abs(en_es - en_en) <= 5, f'lang="es": {en_es}, lang="en": {en_en}'
    assert 'id="creditos"' in pagina                   # ahí llega el enlace "Créditos" del mapa


def test_los_textos_publicos_no_llaman_probabilidad_ni_porcentaje_al_indice():
    """Regla del proyecto: el riesgo es un índice relativo de 0 a 100, nunca un "%" ni una probabilidad."""
    for archivo in ("inicio.js", "zona.js", "copiloto.js", "textos-en.js"):
        codigo = (WEB / archivo).read_text(encoding="utf-8")
        assert not re.search(r"\$\{[^}]*riesgo[^}]*\}\s*%", codigo), archivo
        assert not re.search(r"(?i)probability of (a )?(debris|flood)", codigo.replace("not the probability", "")), archivo


# ------------------------------ páginas y archivos ------------------------------

def test_las_paginas_y_sus_archivos_se_sirven(cliente):
    inicio = cliente.get("/")
    assert inicio.status_code == 200 and 'id="panel-hoy"' in inicio.text and 'id="reportar-boton"' in inicio.text
    for ruta in re.findall(r'<(?:script src|link rel="stylesheet" href)="(/static/[^"]+)"', inicio.text):
        assert cliente.get(ruta).status_code == 200, ruta
    assert {"/static/comun.js", "/static/textos-en.js", "/static/inicio.js", "/static/reportar.js", "/static/zona.js",
            "/static/cuenta.js", "/static/copiloto.js", "/static/comunidad.js", "/static/prepara.js", "/static/yaku.js"} <= set(
        re.findall(r'<script src="(/static/[^"]+)"', inicio.text))
    assert '<link rel="stylesheet" href="/static/zona.css">' in inicio.text
    for ruta in ("/como-funciona", "/how-it-works"):
        pagina = cliente.get(ruta)
        assert pagina.status_code == 200 and "VIGÍA" in pagina.text and "/static/comun.js" in pagina.text
    assert cliente.get("/api/salud").json()["ok"] is True


def test_la_pagina_principal_carga_los_textos_antes_que_el_codigo_que_los_usa(cliente):
    orden = [cliente.get("/").text.index(f"/static/{archivo}") for archivo in
             ("comun.js", "textos-en.js", "inicio.js", "cuenta.js", "reportar.js", "zona.js", "copiloto.js", "comunidad.js",
              "prepara.js", "yaku.js")]   # cada uno usa lo de los anteriores
    assert orden == sorted(orden)


def test_el_mapa_tiene_tres_interruptores_y_lo_demas_plegado(cliente):
    """Mapa simplificado: riesgo, reportes y espacios abiertos a la vista; lugares y cauces, en "Más capas";
    las capas técnicas se explican en "Cómo funciona" y solo aparecen al llegar con su enlace."""
    pagina = cliente.get("/").text
    inicio = pagina.index('<details id="capas-mas">')
    principales = pagina[pagina.index('class="capas-principales"'):inicio]
    assert principales.count('type="checkbox"') == 3
    for texto in ("Riesgo por sector", "Reportes de vecinos", "Espacios abiertos"):
        assert f"<b data-t>{texto}</b>" in principales, texto
    assert "verRiesgo(this.checked)" in principales and "window.verRiesgo" in pagina
    tecnicas = pagina.index('<div id="capas-tecnicas" hidden>')
    plegado, ocultas = pagina[inicio:tecnicas], pagina[tecnicas:pagina.index("</details>", inicio)]
    for capa in ("colegios", "salud", "refugios", "quebradas"):
        assert f"verCapa('{capa}'" in plegado, capa
    for capa in ("modelo", "zonas", "ingemmet", "entrenamiento"):
        assert f"verCapa('{capa}'" in ocultas and f"verCapa('{capa}'" not in plegado, capa
    assert 'id="satelite"' in ocultas
    assert 'href="/como-funciona#capas-tecnicas"' in plegado            # dónde están ahora
    # "Cómo funciona" explica cada capa y tiene el enlace que las muestra en el mapa
    como = (WEB / "como-funciona.html").read_text(encoding="utf-8")
    assert 'id="capas-tecnicas"' in como and como.count('href="/?capas=tecnicas#mapa"') == 2
    for capa in ("Índice del modelo (por píxel)", "Zonas de huaico INGEMMET", "Huaicos registrados INGEMMET", "Ejemplos del modelo"):
        assert f"<b>{capa}.</b>" in como, capa
    assert 'get("capas") === "tecnicas"' in pagina and 'getElementById("capas-tecnicas").hidden = false' in pagina


def test_la_pagina_tiene_las_tres_vistas_y_entra_por_mi_zona(cliente):
    """Mi zona es la pantalla de entrada; el copiloto, Prepárate, Comunidad y el mapa son las otras vistas, cada una con su botón."""
    pagina = cliente.get("/").text
    for parte in ('id="vista-zona"', 'id="vista-copiloto"', 'id="vista-preparate"', 'id="vista-comunidad"', 'id="mapa"', 'id="nav"'):
        assert parte in pagina, parte
    assert re.findall(r'<button type="button" data-vista="(\w+)"', pagina) == ["zona", "copiloto", "preparate", "comunidad", "mapa"]
    for vista in ("preparate", "comunidad"):            # lo que no se ve tampoco recibe el teclado
        assert f'document.getElementById("vista-{vista}").inert = vista !== "{vista}"' in pagina, vista
    assert '|| "zona"' in pagina                        # sin #mapa ni #copiloto en el enlace, se entra por Mi zona
    # Mi zona y sus botones no llaman a Gemini: solo piden /api/mi_zona y datos que ya están en data/
    zona = (WEB / "zona.js").read_text(encoding="utf-8")
    assert "/api/mi_zona" in zona and "/api/chat" not in zona
    # El botón redondo del asistente ya no existe: el copiloto es una vista
    assert 'id="chat-boton"' not in pagina and 'id="panel-chat"' in pagina


def test_las_preguntas_con_boton_del_copiloto_no_llaman_a_gemini(cliente):
    """Las preguntas con botón piden /api/copiloto (datos, sin IA); solo la pregunta escrita va a /api/chat."""
    copiloto_js = (WEB / "copiloto.js").read_text(encoding="utf-8")
    assert "/api/copiloto" in copiloto_js and "/api/chat" not in copiloto_js
    assert "window.COPILOTO" in copiloto_js and "window.ZONA" in (WEB / "zona.js").read_text(encoding="utf-8")
    pagina = cliente.get("/").text
    assert pagina.count("/api/chat") == 1 and "sector_id" in pagina      # la pregunta escrita manda la zona elegida
    # Cada pregunta que puede mandar el servidor tiene su texto en inglés
    from app import copiloto
    con_ingles = textos_con_ingles()
    for p in copiloto.PREGUNTAS.values():
        assert p["pregunta"] in con_ingles and p.get("en_simulacion", p["pregunta"]) in con_ingles, p
    assert copiloto.SIN_IA in con_ingles                                  # el aviso de que respondió sin la IA


def test_sin_pronostico_el_mensaje_es_para_el_vecino_y_tiene_ingles(datos):
    """Publicada, la web la lee cualquiera: si falta el pronóstico no se le habla de scripts ni de "esta PC"."""
    from app import herramientas
    datos["pronostico.json"] = {}
    mensaje = herramientas.pronostico_lluvia()["mensaje"]
    assert mensaje == herramientas.SIN_PRONOSTICO and mensaje in textos_con_ingles()
    assert not re.search(r"scripts/|\.py|\bPC\b|Earth Engine", mensaje)
    zona = herramientas.mi_zona("S030")
    assert zona["lluvia"]["mensaje"] == mensaje and "pronóstico de lluvia actualizado" in zona["datos_que_faltan"]


@pytest.mark.skipif(not shutil.which("node"), reason="Sin Node en esta PC no se puede revisar la sintaxis de los .js")
def test_el_microfono_del_copiloto_dicta_pero_no_envia_ni_aparece_si_el_navegador_no_lo_tiene():
    pagina = (WEB / "index.html").read_text(encoding="utf-8")
    boton = re.search(r'<button type="button" id="chat-micro"[^>]*>', pagina).group(0)
    assert " hidden" in boton and 'aria-pressed="false"' in boton and "aria-label=" in boton      # oculto hasta saber que hay dictado
    assert pagina.index('id="pregunta"') < pagina.index('id="chat-micro"') < pagina.index('id="chat-enviar"')   # orden del teclado
    assert 'id="chat-dictado" class="chat-dictado" role="status"' in pagina                       # el estado se anuncia
    dictado = pagina[pagina.index("// ── Hablarle al copiloto ──"):]
    dictado = dictado[:dictado.index("</script>")]
    assert "window.SpeechRecognition || window.webkitSpeechRecognition" in dictado and "if (!Reconocedor) return;" in dictado
    assert '"es-PE"' in dictado and '"en-GB"' in dictado
    assert "VIGIA.callar()" in dictado                               # no se graba la lectura en voz alta
    assert "No digas tu nombre ni tu teléfono" in dictado
    # Dictar solo llena el cuadro: enviar sigue siendo cosa de la persona, y el audio nunca pasa por VIGÍA
    for prohibido in ("preguntar(", "fetch(", "requestSubmit", "/api/"):
        assert prohibido not in dictado, prohibido
    # Los dos archivos que apagan "Enviar" mientras responde lo buscan por su id, no como "el primer botón"
    for archivo in ("index.html", "copiloto.js"):
        assert '#chat-form button")' not in (WEB / archivo).read_text(encoding="utf-8"), archivo
    como = (WEB / "como-funciona.html").read_text(encoding="utf-8")
    assert "VIGÍA no recibe ni guarda el audio" in como and "VIGÍA neither receives nor stores the audio" in como


def test_los_archivos_js_no_tienen_errores_de_sintaxis():
    """Un nombre declarado dos veces deja la página entera en blanco: Node lo detecta sin abrir un navegador."""
    for archivo in sorted(WEB.glob("*.js")):
        revision = subprocess.run(["node", "--check", str(archivo)], capture_output=True, text=True, encoding="utf-8")
        assert revision.returncode == 0, f"{archivo.name}: {revision.stderr[:400]}"


# ------------------------------ datos de la instalación y código QR ------------------------------

def test_config_da_el_bot_y_solo_un_identificador_de_google_de_verdad(cliente, monkeypatch):
    assert cliente.get("/api/config").json() == {"google_client_id": None, "telegram_bot": "vigia_de_prueba_bot",
                                                 "telegram_enlace": "https://t.me/vigia_de_prueba_bot",
                                                 "fotos_comunidad": False}       # sin FOTOS_COMUNIDAD no se guardan fotos
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "pega_aqui_tu_id")                  # el valor de ejemplo no cuenta
    assert cliente.get("/api/config").json()["google_client_id"] is None
    monkeypatch.setenv("GOOGLE_CLIENT_ID", " 123-abc.apps.googleusercontent.com ")
    assert cliente.get("/api/config").json()["google_client_id"] == "123-abc.apps.googleusercontent.com"
    # Lo único que sale de la instalación: nada de claves ni tokens
    assert set(cliente.get("/api/config").json()) == {"google_client_id", "telegram_bot", "telegram_enlace", "fotos_comunidad"}


def test_el_qr_abre_el_bot_y_con_sector_lleva_el_id_para_suscribir(cliente, monkeypatch):
    general, de_sector = cliente.get("/api/telegram/qr.svg"), cliente.get("/api/telegram/qr.svg?sector=S030")
    for qr in (general, de_sector):
        assert qr.status_code == 200 and qr.headers["content-type"].startswith("image/svg+xml") and qr.text.startswith("<svg")
    assert general.text != de_sector.text
    assert cliente.get("/api/telegram/qr.svg?sector=S999").status_code == 404   # no se arma un enlace con cualquier texto
    monkeypatch.setattr(main.telegram, "nombre_del_bot", lambda: None)
    assert cliente.get("/api/telegram/qr.svg").status_code == 404 and cliente.get("/api/config").json()["telegram_enlace"] is None


# ------------------------------ "Hoy en el distrito" ------------------------------

def test_el_resumen_del_distrito_cuenta_cada_sector_una_sola_vez(cliente):
    r = cliente.get("/api/resumen").json()
    assert r["hay_dato"] and r["sectores"] == 44 and r["repeticion"] is False
    for reparto in (r["por_nivel_de_alerta"], r["por_riesgo_del_terreno"]):
        assert sum(n["sectores"] for n in reparto.values()) == 44
        assert sum(n["personas"] for n in reparto.values()) == r["personas"] > 200_000
    assert [r["por_riesgo_del_terreno"][n]["sectores"] for n in ("bajo", "medio", "alto")] == [4, 16, 24]
    assert list(r["por_nivel_de_alerta"]) == ["normal", "atención", "alerta", "alerta alta"]
    assert "no significa sin riesgo" in r["nota"] and "no reemplaza" in r["aviso_legal"].lower()
    assert "chat" not in str(r).lower()                 # es un resumen: no lleva nada de las personas


def test_el_resumen_en_la_repeticion_sube_el_13_de_marzo_y_no_el_18(cliente):
    dia_13 = cliente.get("/api/resumen?fecha=2023-03-13").json()
    assert dia_13["repeticion"] and dia_13["fecha_simulada"] == "2023-03-13" and dia_13["hay_detonante"]
    assert [dia_13["por_nivel_de_alerta"][n]["sectores"] for n in ("normal", "atención", "alerta", "alerta alta")] == [0, 4, 16, 24]
    assert dia_13["hubo_huaicos_en_el_distrito"] and len(dia_13["razones"]) == 2
    assert "nivel Nivel" not in " ".join(dia_13["razones"])
    # El 18 de marzo hubo huaicos y VIGÍA no habría tenido detonante: se muestra tal cual
    dia_18 = cliente.get("/api/resumen?modo=repeticion_2023&fecha=2023-03-18").json()
    assert dia_18["hay_detonante"] is False and dia_18["hubo_huaicos_en_el_distrito"]
    assert dia_18["por_nivel_de_alerta"]["normal"]["sectores"] == 44


# ------------------------------ "Cómo funciona la IA" ------------------------------

def test_las_reglas_salen_del_codigo_y_no_copiadas_a_mano(cliente):
    r = cliente.get("/api/reglas").json()
    assert r["lluvia"]["umbral_mm"] == main.herramientas.UMBRAL_LLUVIA_MM == 15
    assert r["lluvia"]["dias_medidos"] == 1057 and 5 < r["lluvia"]["pct_dias_sobre_umbral"] < 8
    assert r["aviso_senamhi"] == {"nivel_minimo": 3, "horas_valido": 24}
    assert r["reportes"]["max_por_persona_por_hora"] == main.avisos.MAX_REPORTES_POR_HORA
    assert r["reportes"]["gravedades_que_avisan"] == ["media", "alta"]
    assert len(r["asistente"]["herramientas"]) == 9 and "sin calibrar" in r["nota"]


def test_el_resumen_del_modelo_trae_la_prueba_exigente_y_dice_que_no_es_probabilidad(cliente):
    m = cliente.get("/api/modelo/resumen").json()
    assert m["bloque_km"] == 2 and m["algoritmo"]
    assert "SageMaker" in m["algoritmo"]                 # el modelo se entrena en el notebook de SageMaker
    # Lo que se ve en el mapa (modelo + regla de inundación) y la prueba difícil, donde vive gente.
    # Son los números de la corrida del 12 dic en SageMaker: si se vuelve a entrenar, se actualizan aquí.
    assert m["en_el_mapa"]["auc"] == pytest.approx(0.9295, abs=0.001) and m["modelo_solo"]["auc"] == pytest.approx(0.945, abs=0.001)
    assert m["donde_vive_gente"]["auc"] == pytest.approx(0.8545, abs=0.001) and m["donde_vive_gente"]["lugares_probados"] == 300
    # El modelo al azar da más alto que la validación por bloques: por eso se muestra la exigente
    assert m["al_azar"]["auc"] > m["en_el_mapa"]["auc"]
    assert 80 < m["donde_vive_gente"]["pct_huaicos_ingemmet_marcados"] < m["donde_vive_gente"]["pct_inundaciones_ingemmet_marcadas"] < 100
    assert "no es una probabilidad" in m["que_mide"] and m["limites"]


def test_las_preguntas_de_prueba_del_asistente_se_pueden_leer(cliente):
    p = cliente.get("/api/asistente_pruebas").json()
    assert p["hay_dato"] is True and len(p) > 2
