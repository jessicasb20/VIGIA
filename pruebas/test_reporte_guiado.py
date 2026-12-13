"""Pruebas del reporte guiado y de su modo práctica (web/reportar.js, web/reportar.css y web/ejemplo-reporte.svg).

El reporte desde la web va en tres pasos (foto, lugar y enviar) y termina en una pantalla que explica qué pasó.
La práctica recorre los mismos pasos con una imagen y un lugar de ejemplo, y de ella no sale nada.

Aquí se comprueba lo que se puede leyendo los archivos y pidiéndolos al servidor; no se usa un navegador (cómo se
ve y el recorrido completo se revisan con Playwright, receta en CLAUDE.md). Las reglas del servidor para aceptar
un reporte y avisar están en test_reportes_web.py y test_avisos.py: el reporte guiado no las cambia.
"""
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import main

WEB = Path(__file__).resolve().parent.parent / "web"
CADENA = r'"((?:[^"\\]|\\.)*)"'


@pytest.fixture(scope="module")
def codigo() -> str:
    """web/reportar.js sin el diccionario en inglés ni los comentarios: solo lo que se ejecuta."""
    completo = (WEB / "reportar.js").read_text(encoding="utf-8")
    programa = completo[completo.index("(() => {"):]
    return re.sub(r"(?m)(^|\s)//.*$", "", programa)


@pytest.fixture
def cliente(monkeypatch):
    monkeypatch.setattr(main.actualizar, "en_segundo_plano", lambda: False)
    monkeypatch.setattr(main.telegram, "nombre_del_bot", lambda: "vigia_de_prueba_bot")
    return TestClient(main.app)


def funcion(codigo: str, nombre: str) -> str:
    """El texto de una función del archivo (todas están a dos espacios del margen y cierran con "  }")."""
    hallada = re.search(r"(?m)^  (?:async )?function " + re.escape(nombre) + r"\(.*?^  \}$", codigo, re.S)
    assert hallada, f"no se encontró la función {nombre}"
    return hallada.group(0)


def frases(texto: str) -> list:
    return [frase.strip() for frase in re.split(r"(?<=[.!?:])\s+", texto) if frase.strip()]


# ------------------------------ lo que usan los demás archivos ------------------------------

def test_sigue_enganchado_al_boton_y_publica_abrir_y_practicar(codigo):
    assert '$("reportar-boton")' in codigo and 'boton.addEventListener("click"' in codigo
    assert "window.abrirReporte = punto => abrir(punto);" in codigo            # lo llaman index.html e inicio.js
    publico = codigo[codigo.index("window.REPORTAR = {"):]
    assert "abrir: punto => abrir(punto)" in publico
    assert "practicar: ({ alTerminar } = {}) => abrir(null, { practica: true, alTerminar })" in publico


def test_quien_lo_llama_desde_otros_archivos_sigue_encontrandolo():
    """index.html, inicio.js y zona.js abren el reporte con abrirReporte o tocando #reportar-boton."""
    assert 'id="reportar-boton"' in (WEB / "index.html").read_text(encoding="utf-8")
    usos = sum(len(re.findall(r"abrirReporte\(|reportar-boton", (WEB / archivo).read_text(encoding="utf-8")))
               for archivo in ("index.html", "inicio.js", "zona.js"))
    assert usos >= 2


# ------------------------------ los tres pasos ------------------------------

def test_son_tres_pasos_foto_lugar_y_enviar_con_el_avance_a_la_vista(codigo):
    assert 'const PASOS = ["foto", "lugar", "enviar"];' in codigo
    assert codigo.count('t("Paso {n} de 3"') >= 2                              # en el avance y en el título de cada paso (lo lee "Escuchar")
    avance = funcion(codigo, "pintarAvance")
    assert all(nombre in avance for nombre in ('t("Foto")', 't("Lugar")', 't("Enviar")'))
    for paso in ("foto", "lugar", "enviar"):
        assert f'paso("{paso}",' in codigo                                     # cada paso tiene su pantalla
    assert 'PASOS.forEach(paso => { $("rep-paso-" + paso).hidden = paso !== id; });' in codigo   # se ve uno solo a la vez


def test_siguiente_y_enviar_solo_aparecen_cuando_el_paso_esta_hecho(codigo):
    pie = funcion(codigo, "pintarPie")
    assert "n === 1 ? !!e.foto : n === 2 ? !!e.punto : e.practica || !!sesion()" in pie
    assert '!hecho ? ""' in pie and 'data-accion="seguir"' in pie and 'data-accion="enviar"' in pie
    assert 'data-accion="atras"' in pie and 'data-accion="cerrar"' in pie


def test_no_se_envia_sin_foto_sin_lugar_o_sin_sesion(codigo):
    enviar = funcion(codigo, "enviar")
    antes_de_enviar = enviar[:enviar.index("fetch(")]
    for falta in ('t("Falta la foto.")', 't("Falta marcar el lugar.")', 't("Falta iniciar sesión con Google.")'):
        assert falta in antes_de_enviar, falta
    assert "Authorization: \"Bearer \" + s.token" in enviar                    # la sesión de Google sigue siendo obligatoria


def test_la_pantalla_final_explica_que_paso_y_deja_los_telefonos_a_la_vista(codigo):
    final = funcion(codigo, "pintarResultado")
    for frase in ('t("Qué pasó con tu reporte")', 't("La IA revisó la foto.")', 't("La IA no pudo revisar la foto.")',
                  't("Se ubicó el cauce más cercano.")', 't("Se avisó a los vecinos aguas abajo.")', 't("No se avisó a nadie.")',
                  't("La foto no se guardó.")', "captura", "telefonos()", "d.aviso_legal"):
        assert frase in final, frase
    # Lo que dice depende de lo que respondió el servidor: si la IA falló o era una captura, no se dice que se avisó
    assert 'd.estado === "error"' in final and "aceptado && d.hubo_aviso && llegaron > 0" in final
    assert 'TELEFONOS = [["115", "Defensa Civil"], ["116", "Bomberos"], ["105", "Policía"]]' in codigo


def test_el_aviso_de_peligro_y_los_telefonos_estan_en_los_tres_pasos(codigo):
    crear = funcion(codigo, "crear")
    assert 'id="rep-peligro"' in crear and 'id="rep-llamar"' in crear
    assert crear.count("telefonos()") >= 2
    assert "Si estás en peligro, no te quedes a tomar fotos." in crear
    paso = funcion(codigo, "pintarPaso")
    assert '$("rep-peligro").hidden = e.paso !== 1;' in paso and '$("rep-llamar").hidden = e.paso === 1;' in paso


# ------------------------------ la práctica: no sale nada ------------------------------

def test_solo_hay_un_lugar_que_envia_al_servidor_y_la_practica_sale_antes(codigo):
    assert codigo.count("/api/reportar") == 1 and codigo.count("fetch(") == 2  # el reporte y /api/config
    enviar = funcion(codigo, "enviar")
    assert enviar.index("if (e.practica) return enviarPractica();") < enviar.index("fetch(")
    preparar = funcion(codigo, "preparar")
    assert preparar.index("if (e.practica) return pintarFormulario();") < preparar.index("fetch(")
    assert "if (!e.practica) cargarGoogle()" in funcion(codigo, "pintarFormulario")   # ni siquiera se pide el botón de Google


def test_la_practica_no_llama_al_servidor_ni_pide_camara_ubicacion_o_sesion(codigo):
    for nombre in ("enviarPractica", "pintarFinDePractica"):
        cuerpo = funcion(codigo, nombre)
        for prohibido in ("fetch(", "XMLHttpRequest", "sendBeacon", "cargarGoogle", "sesion()", "geolocation", "pedirFoto"):
            assert prohibido not in cuerpo, f"{nombre}: {prohibido}"
    for accion in ("foto-ejemplo", "lugar-ejemplo"):
        linea = next(x for x in codigo.splitlines() if x.strip().startswith(f'"{accion}":'))
        for prohibido in ("pedirFoto", "usarUbicacion", "elegirEnMapa", "geolocation", "fetch("):
            assert prohibido not in linea, f"{accion}: {prohibido}"
    # En la práctica los botones de los pasos 1 y 2 son los de ejemplo, no los de la cámara ni la ubicación
    foto, lugar = funcion(codigo, "pintarFoto"), funcion(codigo, "pintarLugar")
    assert foto.index("if (e.practica)") < foto.index('data-accion="camara"')
    assert lugar.index("if (e.practica)") < lugar.index('data-accion="gps"')
    assert 'if (e.practica) { $("rep-sesion").innerHTML = ""; pintarPie(); }' in funcion(codigo, "pintarEnvio")


def test_la_practica_avisa_una_sola_vez_al_llegar_al_final_y_va_rotulada(codigo):
    practica = funcion(codigo, "enviarPractica")
    assert practica.index("e.alTerminar = null;") < practica.index("avisar();")   # repetir la práctica no vuelve a avisar
    assert practica.index("pintarFinDePractica();") < practica.index("avisar();")  # solo al llegar a la pantalla final
    assert 't("Práctica · no se envía nada")' in funcion(codigo, "crear")
    assert '$("rep-practica").hidden = !e.practica;' in funcion(codigo, "ver")     # el rótulo está en todas las pantallas
    abrir = funcion(codigo, "abrir")
    assert "if (practica || e.practica || (!dialogo.open && e.resultado)) limpiar();" in abrir   # empieza de cero y no deja nada
    final = funcion(codigo, "pintarFinDePractica")
    for frase in ('t("Práctica terminada")', "No se envió nada.", "foto reenviada o una captura", "no responde, tampoco se avisa",
                  "La foto no se guarda.", "aguas abajo de la misma quebrada", "telefonos()"):
        assert frase in final, frase


def test_la_imagen_de_ejemplo_es_un_dibujo_propio_y_se_sirve(cliente, codigo):
    assert 'imagen: "/static/ejemplo-reporte.svg"' in codigo
    respuesta = cliente.get("/static/ejemplo-reporte.svg")
    assert respuesta.status_code == 200 and "svg" in respuesta.headers["content-type"]
    dibujo = respuesta.text
    assert dibujo.lstrip().startswith("<svg") and "<path" in dibujo
    for ajeno in ("<image", "http://", "https://", "<script", "<text", "@import", "url(http"):
        assert ajeno not in dibujo.replace('xmlns="http://www.w3.org/2000/svg"', ""), ajeno   # ni fotos de terceros ni texto


def test_los_estilos_estan_en_su_archivo_y_la_pagina_los_enlaza(cliente, codigo):
    assert 'createElement("style")' not in codigo                              # ya no se inyectan desde el código
    assert '<link rel="stylesheet" href="/static/reportar.css">' in cliente.get("/").text
    estilos = cliente.get("/static/reportar.css")
    assert estilos.status_code == 200
    for regla in ("#reportar .rep-etapas", "#reportar .rep-practica", "#reportar .rep-traza", "#rep-elegir", ".rep-sim"):
        assert regla in estilos.text, regla
    # Botones de al menos 44 px para tocar
    assert "#reportar .dialogo-pie .boton { min-height:44px; }" in estilos.text


# ------------------------------ los textos ------------------------------

def test_las_frases_de_los_pasos_y_de_la_practica_son_cortas(codigo):
    """Regla del plan: frases de menos de 20 palabras."""
    textos = re.findall(r'(?<![\w.])t\(\s*' + CADENA, funcion(codigo, "pintarFinDePractica"))
    inicio = codigo.index("const textosDeLosPasos")
    textos += re.findall(r'(?<![\w.])t\(\s*' + CADENA, codigo[inicio:codigo.index("function pintarTextos")])
    assert len(textos) > 15
    largas = [frase for texto in textos for frase in frases(re.sub(r"<[^>]+>", "", texto)) if len(frase.split()) >= 20]
    assert not largas, largas


def test_los_textos_respetan_las_reglas_de_vigia():
    """Nunca "evacúa", nunca "alarma", nunca decir que un lugar es seguro ni prometer cuánto tarda en llegar."""
    todo = (WEB / "reportar.js").read_text(encoding="utf-8")
    assert not re.search(r"(?i)\bevac[uú]a\b|\bevac[uú]en\b|\balarma|\bseguro\b|\bsegura\b|\bsafe\b|llegar[áa] en|minutos en llegar", todo)
    assert "nunca ordena evacuar" in todo                                      # lo único que se dice de evacuar: que VIGÍA no lo ordena


def test_cada_texto_nuevo_tiene_ingles_en_el_diccionario_del_archivo():
    """test_web.py ya lo vigila para todo el archivo; aquí se comprueba además que el inglés no quedó igual al español."""
    todo = (WEB / "reportar.js").read_text(encoding="utf-8")
    diccionario = dict(re.findall(r"(?m)^\s*" + CADENA + r"\s*:\s*\n?\s*" + CADENA, todo[:todo.index("(() => {")]))
    for clave in ("Paso {n} de 3", "Toma una foto", "Marca el lugar", "Envía tu reporte", "Siguiente", "Atrás",
                  "Práctica · no se envía nada", "Práctica terminada", "Qué pasó con tu reporte", "Usar la imagen de ejemplo",
                  "Usar el lugar de ejemplo", "Enviar práctica", "Repetir la práctica", "La foto no se guardó."):
        assert diccionario.get(clave) and diccionario[clave] != clave, clave
    assert "{n}" in diccionario["Paso {n} de 3"]
