/* VIGÍA · idioma y ajustes de accesibilidad, compartidos por todas las páginas (index.html, como-funciona.html).

   Se carga en el <head> SIN defer, antes de pintar: así la página sale de frente en el idioma y con los
   ajustes elegidos, sin parpadeo.

   Idioma: ?lang=en en el enlace > lo guardado en este navegador > el idioma del navegador (español si
   empieza con "es"; si no, inglés). Cambiar de idioma recarga la página.

   Textos:
     t("Buscar sector…")                    el texto en español es la clave: en español se devuelve tal cual
     t("{n} sectores", { n: 44 })           con huecos
     VIGIA.traducciones("en", { "Buscar sector…": "Search sector…" })    cada archivo registra las suyas
     VIGIA.patrones("en", [[/^a (\d+) m del río$/, "$1 m from the river"]])   frases del servidor con números
     VIGIA.deServidor(texto)                traduce una frase que llegó del servidor en español (o la deja igual)
     <span data-t>Sectores</span>           texto fijo del HTML: VIGIA.traducirPagina() lo cambia
     <p data-t-html>Hola, <b>VIGÍA</b></p>  igual, pero la traducción lleva etiquetas
     <input data-t-attr="placeholder aria-label" placeholder="Buscar sector…">   atributos

   Ajustes (se guardan solo en este navegador): viven en <html data-colores data-letra data-contraste
   data-movimiento> y el CSS de cada página responde a esos atributos. Al cambiar uno se lanza el evento
   "vigia:ajustes" (detail: { clave, valor }). */
const VIGIA = (() => {
  const IDIOMAS = { es: "Español", en: "English" };
  const OPCIONES = {
    tema: ["claro", "oscuro"],                  // claro por defecto; el oscuro es «el valle de noche» de siempre
    colores: ["normal", "daltonismo"],          // daltonismo: azul → amarillo → rojo en vez de verde → ámbar → rojo
    letra: ["normal", "grande", "enorme"],
    contraste: ["normal", "alto"],
    movimiento: ["auto", "poco"],               // auto = lo que diga el sistema de la persona
  };
  // Colores de los datos. La de daltonismo cambia el verde por azul (el verde y el rojo son los que más se
  // confunden) y aclara el amarillo: los tres se distinguen también por lo claros u oscuros que son.
  const PALETAS = {
    normal:     { bajo: "#2fb47c", medio: "#f2b233", alto: "#ff5a44", sinDato: "#5d6d7b",
                  avisoVecino: "#ff9a3d", alertaComunitaria: "#ff5a44", sinAviso: "#8496a5", subioNivel: "#f2b233",
                  apto: "#4ade80", menosExpuesto: "#9aa9b5" },
    daltonismo: { bajo: "#4f8fe6", medio: "#f6e58d", alto: "#e8452c", sinDato: "#5d6d7b",
                  avisoVecino: "#f6e58d", alertaComunitaria: "#e8452c", sinAviso: "#8496a5", subioNivel: "#f6e58d",
                  apto: "#4f8fe6", menosExpuesto: "#9aa9b5" },
  };

  const leer = clave => { try { return JSON.parse(localStorage.getItem(clave)); } catch (e) { return null; } };
  const guardar = (clave, valor) => { try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* modo privado */ } };

  const pedido = new URLSearchParams(location.search).get("lang");
  const delNavegador = (navigator.language || "es").toLowerCase().startsWith("es") ? "es" : "en";
  const idioma = [pedido, leer("vigia_idioma"), delNavegador].find(i => i in IDIOMAS);
  if (pedido in IDIOMAS) guardar("vigia_idioma", pedido);

  const ajustes = Object.fromEntries(Object.entries(OPCIONES).map(([clave, valores]) => [clave, valores[0]]));
  for (const [clave, valor] of Object.entries(leer("vigia_ajustes") || {}))
    if (OPCIONES[clave]?.includes(valor)) ajustes[clave] = valor;

  const raiz = document.documentElement;
  function aplicar() {
    raiz.lang = idioma;
    raiz.dataset.idioma = idioma;
    for (const clave in OPCIONES) raiz.dataset[clave] = ajustes[clave];
  }
  aplicar();

  // ----- Textos -----
  const diccionarios = {}, listasDePatrones = {};
  function traducciones(id, textos) { Object.assign(diccionarios[id] ||= {}, textos); }
  function patrones(id, lista) { (listasDePatrones[id] ||= []).push(...lista); }
  function t(texto, datos) {
    let salida = (idioma !== "es" && diccionarios[idioma]?.[texto]) || texto;
    if (datos) salida = salida.replace(/\{(\w+)\}/g, (todo, clave) => clave in datos ? datos[clave] : todo);
    return salida;
  }
  // Frases que arma el servidor en español (niveles, motivos, factores del modelo): primero se busca la frase
  // entera, después los patrones. Lo que no se reconoce se deja en español: mejor eso que inventar.
  function deServidor(texto) {
    if (idioma === "es" || texto == null || typeof texto !== "string") return texto;
    const limpio = texto.trim(), exacto = diccionarios[idioma]?.[limpio];
    if (exacto) return exacto;
    for (const [patron, reemplazo] of listasDePatrones[idioma] || [])
      if (patron.test(limpio)) return limpio.replace(patron, reemplazo);
    return texto;
  }
  function traducirPagina(dentroDe = document) {
    if (idioma === "es") return;
    dentroDe.querySelectorAll("[data-t]").forEach(el => {
      el.dataset.t ||= el.textContent.trim().replace(/\s+/g, " ");
      el.textContent = t(el.dataset.t);
    });
    dentroDe.querySelectorAll("[data-t-html]").forEach(el => {
      el.dataset.tHtml ||= el.innerHTML.trim().replace(/\s+/g, " ");
      el.innerHTML = t(el.dataset.tHtml);
    });
    dentroDe.querySelectorAll("[data-t-attr]").forEach(el => {
      for (const atributo of el.dataset.tAttr.split(" ")) {
        const original = "es" + atributo.replace(/(^|-)(\w)/g, (todo, guion, letra) => letra.toUpperCase());
        el.dataset[original] ||= el.getAttribute(atributo) || "";
        el.setAttribute(atributo, t(el.dataset[original]));
      }
    });
  }
  document.addEventListener("DOMContentLoaded", () => traducirPagina());

  // ----- Números y fechas según el idioma -----
  const MESES = { es: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
                  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
  // 5.2 -> "5,2" en español y "5.2" en inglés (sin separador de miles: son milímetros, índices y kilómetros)
  const numero = valor => idioma === "es" ? String(valor).replace(".", ",") : String(valor);
  const entero = valor => Number(valor).toLocaleString(idioma === "es" ? "es-PE" : "en-US");
  // "2023-03-13" -> "13 mar 2023" / "13 Mar 2023"
  const fechaCorta = f => `${+f.slice(8, 10)} ${(MESES[idioma] || MESES.es)[+f.slice(5, 7) - 1]} ${f.slice(0, 4)}`;

  // ----- Cambios -----
  function cambiarIdioma(id) {
    if (!(id in IDIOMAS) || id === idioma) return;
    guardar("vigia_idioma", id);
    const enlace = new URL(location.href);
    enlace.searchParams.delete("lang");         // si no, el ?lang= del enlace volvería a mandar
    location.replace(enlace);
  }
  function cambiar(clave, valor) {
    if (!OPCIONES[clave]?.includes(valor)) return;
    ajustes[clave] = valor;
    guardar("vigia_ajustes", ajustes);
    aplicar();
    dispatchEvent(new CustomEvent("vigia:ajustes", { detail: { clave, valor } }));
  }
  const pocoMovimiento = () => ajustes.movimiento === "poco" || matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ----- Leer en voz alta -----
  // Primero la voz de Amazon Polly: POST /api/voz devuelve un MP3 (app/voz.py). Si no responde (sin conexión,
  // el servidor sin sesión de AWS, texto demasiado largo), lee el propio navegador. Se lee UNA cosa a la vez.
  const VOZ_MAX = 6000;                               // lo más largo que acepta /api/voz (MAX_CARACTERES)
  const MINUTOS_SIN_POLLY = 5;                        // tras un fallo de /api/voz no se insiste enseguida
  const SILENCIO = "data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA";
  const vozDelNavegador = "speechSynthesis" in window;
  // Un solo reproductor para toda la página: en iPhone solo suena el que se activó dentro de un toque
  const reproductor = typeof Audio === "function" ? new Audio() : null;
  const hayVoz = vozDelNavegador || !!reproductor;
  let lectura = null;                                 // la lectura en curso: { fin, control }
  let direccion = null;                               // dirección temporal del MP3 que está sonando
  let sinPollyHasta = 0;

  const soltar = () => { if (direccion) { URL.revokeObjectURL(direccion); direccion = null; } };

  function conElNavegador(texto, fin) {
    if (!vozDelNavegador) return fin();
    const frase = new SpeechSynthesisUtterance(texto);
    frase.lang = idioma === "es" ? "es-PE" : "en-GB";
    // Se prefiere una voz del mismo idioma instalada en el equipo; si no hay de ese país, cualquiera del idioma
    const voces = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith(idioma));
    const voz = voces.find(v => v.lang === frase.lang) || voces[0];
    if (voz) frase.voice = voz;
    frase.rate = 0.95;
    frase.onend = frase.onerror = fin;
    speechSynthesis.speak(frase);
  }

  // Corta lo que se esté leyendo (o pidiendo) y avisa a quien lo pidió, para que su botón vuelva a "Escuchar"
  function callar() {
    const anterior = lectura;
    lectura = null;
    anterior?.control?.abort();
    if (reproductor) {
      reproductor.onended = reproductor.onerror = null;
      reproductor.pause();
      soltar();
    }
    if (vozDelNavegador) speechSynthesis.cancel();
    anterior?.fin();
  }

  // guardar: false para un texto que no se va a repetir (la respuesta a una pregunta escrita): no se guarda su audio
  function decir(texto, alTerminar, { guardar = true } = {}) {
    callar();
    const limpio = String(texto).replace(/\s+/g, " ").trim();
    if (!hayVoz || !limpio) return false;
    const esta = { control: null, listo: false };
    esta.fin = () => {
      if (esta.listo) return;
      esta.listo = true;
      if (lectura === esta) lectura = null;
      alTerminar?.();
    };
    lectura = esta;
    if (!reproductor || limpio.length > VOZ_MAX || Date.now() < sinPollyHasta) {
      conElNavegador(limpio, esta.fin);
      return true;
    }
    // Todavía dentro del toque: el reproductor suena un instante en silencio. Así el celular lo deja sonar
    // después, cuando llegue el audio (los navegadores no dejan empezar un sonido fuera de un toque).
    reproductor.src = SILENCIO;
    reproductor.play()?.catch(() => {});
    esta.control = new AbortController();
    fetch("/api/voz", { method: "POST", headers: { "Content-Type": "application/json" }, signal: esta.control.signal,
                        body: JSON.stringify({ texto: limpio, idioma: idioma === "en" ? "en" : "es", guardar }) })
      .then(r => {
        if (!r.ok) throw Object.assign(new Error("voz"), { estado: r.status });
        return r.blob();
      })
      .then(mp3 => {
        if (lectura !== esta) return;                 // se calló, o se pidió otra lectura, mientras llegaba
        soltar();
        direccion = URL.createObjectURL(mp3);
        reproductor.onended = () => { soltar(); esta.fin(); };
        reproductor.onerror = () => { reproductor.onended = reproductor.onerror = null; soltar(); conElNavegador(limpio, esta.fin); };
        reproductor.src = direccion;
        return reproductor.play();
      })
      .catch(error => {
        if (lectura !== esta) return;
        // 413 = texto muy largo y 429 = muchas lecturas seguidas: Polly sigue en pie para la próxima
        if (![413, 429].includes(error.estado)) sinPollyHasta = Date.now() + MINUTOS_SIN_POLLY * 60000;
        reproductor.onended = reproductor.onerror = null;
        reproductor.pause();
        soltar();
        conElNavegador(limpio, esta.fin);
      });
    return true;
  }
  addEventListener("pagehide", callar);

  return { idioma, IDIOMAS, OPCIONES, ajustes, t, traducciones, patrones, deServidor, traducirPagina,
           numero, entero, fechaCorta, meses: MESES[idioma] || MESES.es,
           cambiarIdioma, cambiar, pocoMovimiento, paleta: () => PALETAS[ajustes.colores] || PALETAS.normal,
           hayVoz, decir, callar, leer, guardar };
})();
const t = VIGIA.t;
