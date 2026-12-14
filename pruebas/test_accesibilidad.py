"""Lista de accesibilidad (opcional 14 del plan, sección 10): lo que se puede vigilar leyendo el código de la web.

No abre un navegador: comprueba que las reglas que se midieron a mano (pantalla ampliada al 200 %, teclado,
nombres) sigan escritas. Las medidas de verdad se hicieron con Edge y están en el plan.
"""
import re
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / "web"
ZONA_CSS = (WEB / "zona.css").read_text(encoding="utf-8")
YAKU_CSS = (WEB / "yaku.css").read_text(encoding="utf-8")
INDEX = (WEB / "index.html").read_text(encoding="utf-8")


def leer(nombre: str) -> str:
    return (WEB / nombre).read_text(encoding="utf-8")


def bloques(css: str, consulta: str) -> str:
    """El contenido de todos los @media que empiezan con esa consulta (juntos)."""
    junto, desde = "", 0
    while True:
        i = css.find("@media " + consulta, desde)
        if i < 0:
            return junto
        abre = css.index("{", i)
        nivel, j = 1, abre + 1
        while nivel:
            nivel += {"{": 1, "}": -1}.get(css[j], 0)
            j += 1
        junto += css[abre + 1:j - 1]
        desde = j


BAJAS = bloques(ZONA_CSS, "(max-height:480px)")


def test_las_ventanas_bajas_tienen_sus_reglas_y_no_tocan_los_tamanos_normales():
    """Pantalla ampliada al 200 %: 1280 × 800 se vuelve 640 × 400. Las reglas solo actúan con poco alto."""
    assert BAJAS, "falta el bloque de ventanas bajas en web/zona.css"
    for consulta in re.findall(r"@media ([^{]+)\{", ZONA_CSS + YAKU_CSS):
        if "max-height" in consulta:
            alto = int(re.search(r"max-height:(\d+)px", consulta).group(1))
            assert alto <= 520, f"una regla de ventana baja con tanto alto cambiaría los tamaños normales: {consulta}"
            assert "width" in consulta, f"cada regla de ventana baja dice para qué ancho es: {consulta}"
    # la barra y las barras de abajo pierden alto
    assert "#lecturas" in BAJAS and "#nav button" in BAJAS and "#tabs button" in BAJAS
    # la guía de Yaku tiene las suyas en yaku.css, que se carga después de zona.css (ahí sí mandan)
    yaku = bloques(YAKU_CSS, "(max-height:480px)")
    assert ".yaku-franja" in yaku and ".yaku-cuerpo" in yaku
    assert ".yaku" not in BAJAS, "las reglas de la guía de Yaku van en yaku.css: en zona.css no tienen efecto"


def test_en_ventanas_bajas_los_telefonos_siguen_a_la_vista_y_los_botones_se_pueden_tocar():
    for regla in re.findall(r"([^{}]+)\{([^{}]*)\}", BAJAS):
        selector, cuerpo = regla
        if "display:none" in cuerpo.replace(" ", ""):
            assert ".emergencia" not in selector and "#nav button" not in selector.replace("svg", ""), selector
            # lo único que se quita es adorno: el encabezado del copiloto, el medidor de lluvia y los iconos
            assert re.search(r"chat-cabeza|lluvia-medidor|svg", selector), f"se oculta algo que no es adorno: {selector.strip()}"
    alto = re.search(r"#nav button\s*\{[^}]*min-height:(\d+)px", BAJAS)
    assert alto and int(alto.group(1)) >= 44, "las pestañas de la navegación deben medir 44 px o más también en ventanas bajas"


def test_el_nombre_de_la_app_no_desaparece_para_el_lector_de_pantalla():
    """En ventanas bajas la marca queda en su icono: el <h1> se esconde a la vista, no con display:none."""
    regla = re.search(r"#barra h1\s*\{([^}]*)\}", BAJAS)
    assert regla and "clip-path" in regla.group(1) and "display" not in regla.group(1)


def test_la_navegacion_marca_la_vista_actual_sin_depender_del_color():
    assert 'setAttribute("aria-current"' in INDEX
    pestañas = re.findall(r'<button type="button" data-vista="(\w+)"[^>]*>(.*?)</button>', INDEX, flags=re.S)
    assert [v for v, _ in pestañas] == ["zona", "copiloto", "preparate", "comunidad", "mapa"]
    for vista, dentro in pestañas:
        assert re.search(r"<span[^>]*>[^<]+</span>", dentro), f"la pestaña {vista} necesita su nombre escrito, no solo el icono"
        assert 'aria-hidden="true"' in dentro, f"el icono de la pestaña {vista} no debe leerse"


# ───── Teclado: al repintar una lista no se pierde el foco (repaso del 13 dic) ─────

def test_comunidad_devuelve_el_foco_al_boton_despues_de_repintar():
    js = leer("comunidad.js")
    pintar = js[js.index("function pintar()"):js.index("function botonConFoco()")]
    assert "botonConFoco()" in pintar and ".focus({ preventScroll: true })" in pintar
    assert pintar.index("botonConFoco()") < pintar.index("cuerpo.innerHTML") < pintar.index(".focus(")


def test_la_cuenta_no_suelta_el_foco_al_guardar_un_lugar_ni_al_cerrar_su_ventana():
    js = leer("cuenta.js")
    en_mi_zona = js[js.index("function pintarEnMiZona()"):js.index("function pintarLasDos(")]
    assert "marcaDe(f)" in en_mi_zona and ".focus({ preventScroll: true })" in en_mi_zona
    assert "? marcaDe(b)" in js, "el botón que se aprieta queda apagado mientras se guarda: hay que recordar cuál era"
    cierre = js[js.index('d.addEventListener("close"'):js.index("document.body.appendChild(d)")]
    assert "abridor" in cierre and "focus" in cierre, "al cerrar la ventana el foco vuelve a quien la abrió"
    assert "focoDeVentana()" in js[js.index("function pintarVentana()"):js.index("async function borrarCuenta(")]


def test_preparate_deja_el_foco_en_el_paso_al_volver_atras_y_al_quitar_el_saludo():
    js = leer("prepara.js")
    # en el plan familiar, cada botón que repinta el paso deja el foco en él (alPaso)
    for boton in ("#prep-atras", "#prep-rehacer", "#prep-a-pregunta"):
        linea = next(l for l in js.splitlines() if boton in l and "onclick" in l)
        assert "pintar(); alPaso();" in linea, f"{boton} repinta el paso y pierde el foco"
    saludo = js[js.index("function saludo()"):js.index("// ----- Arranque y cambios que vienen de fuera")]
    assert "caja.remove()" in saludo and ".focus(" in saludo


def test_los_campos_del_plan_muestran_el_foco():
    """Sin contorno, el foco se ve en la línea de abajo y el fondo; con alto contraste vuelve el contorno."""
    css = leer("prepara.css")
    regla = re.search(r"\.prep-campo input:focus-visible\s*\{([^}]*)\}", css).group(1)
    assert "box-shadow" in regla and "background" in regla
    assert re.search(r'html\[data-contraste="alto"\] \.prep-campo input:focus-visible\s*\{[^}]*outline:3px', css)

