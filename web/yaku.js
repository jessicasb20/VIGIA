/* VIGÍA · simulación guiada "Revive el ciclón Yaku" (marzo de 2023).

   Un botón en la barra reemplaza la lista de fechas del modo Repetición y abre una guía de cinco momentos, con
   "Anterior" y "Siguiente":
     1. Lluvia prevista  →  2. Aviso del SENAMHI  →  3. Un vecino envía una foto  →
     4. El aviso llega aguas abajo  →  5. Qué habría cambiado

   · Los datos salen de GET /api/simulacion/yaku (app/simulacion.py): la lluvia (GFS) y los avisos (SENAMHI) son
     los de verdad de esos días; el reporte del vecino y su mensaje son RECREADOS, y se dice en pantalla.
     No se llama a Gemini ni se envía nada.
   · Cada momento pone su día en toda la página con el mismo mecanismo de siempre (el <select id="rep-dia">, que
     sigue existiendo pero ya no se ve): la barra, "Mi zona" y el mapa quedan en ese día.
   · La guía es una hoja que tapa la escena. Se puede plegar para mirar "Mi zona" o el mapa de ese día: entonces
     la franja amarilla de la simulación trae "Volver a la guía" y "Salir".
   · Se carga al final, después de index.html y de los demás archivos, y usa lo suyo: t, ds, esc, irA, fechaSim,
     fechaCorta, mm, mayuscula, textoAvisoLluvia, colorNivel, botonOir, pintarRecorrido, abrirPanel, margen,
     alVolar, esCelular, mapa, avisar, PALETA.
   · Publica window.YAKU = { abrir(), salir(), activa() }.
   · Colores: el celeste para lo que se toca; el amarillo rayado solo para decir "esto es una simulación"; los
     cálidos solo para datos (lluvia que pasa el umbral, color del aviso del SENAMHI, nivel de alerta). */
VIGIA.traducciones("en", {
  "Revive el ciclón Yaku": "Relive Cyclone Yaku",
  "Ciclón Yaku": "Cyclone Yaku",
  "Revive el ciclón Yaku: simulación guiada de marzo de 2023": "Relive Cyclone Yaku: guided simulation of March 2023",
  "Simulación guiada: revive el ciclón Yaku": "Guided simulation: relive Cyclone Yaku",
  "Revive el ciclón Yaku · marzo de 2023": "Relive Cyclone Yaku · March 2023",
  "no es la situación actual": "this is not the current situation",
  "Salir": "Exit",
  "Salir de la simulación": "Exit the simulation",
  "Volver a la guía": "Back to the guide",
  "Anterior": "Back",
  "Siguiente": "Next",
  "Terminar": "Finish",
  "Momento {n} de {total}": "Step {n} of {total}",
  "Los cinco momentos": "The five steps",
  "Lluvia": "Rain",
  "Aviso": "Warning",
  "Foto": "Photo",
  "Aguas abajo": "Downstream",
  "Balance": "Summary",
  "No se pudo abrir la simulación. Revisa la conexión y vuelve a intentarlo.":
    "The simulation could not be opened. Check your connection and try again.",
  "Ejemplo con {zona}. Elige tu zona en «Mi zona» para verlo con la tuya.":
    "Example with {zona}. Choose your area in “My area” to see it with yours.",
  // La línea de tiempo
  "Lluvia prevista en 48 horas, día por día": "Rain forecast for 48 hours, day by day",
  "mm · máximo en el distrito": "mm · district maximum",
  "umbral {mm} mm": "threshold {mm} mm",
  "Los 14 días guardados de marzo de 2023. Toca un día para ver sus datos.":
    "The 14 stored days of March 2023. Tap a day to see its data.",
  "pasa el umbral": "above the threshold",
  "no llega al umbral": "below the threshold",
  "hubo huaicos en el distrito": "debris flows in the district",
  "en {zona}: {nivel}": "in {zona}: {nivel}",
  "Barra naranja: pasa el umbral.": "Orange bar: above the threshold.",
  "Letra: aviso de lluvia del SENAMHI ({letras}).": "Letter: SENAMHI rain warning ({letras}).",
  "Punto: día con huaicos en el distrito.": "Dot: day with debris flows in the district.",
  "Los días con huaicos salen de la prensa y el INDECI: no sabemos qué quebrada se activó cada día.":
    "The days with debris flows come from the press and INDECI: we do not know which ravine was active each day.",
  "Ver este día en «Mi zona»": "See this day in “My area”",
  "Ver los 14 días en una tabla": "See the 14 days as a table",
  "Día": "Day",
  "Lluvia prevista": "Forecast rain",
  "Aviso del SENAMHI": "SENAMHI warning",
  "Huaicos": "Debris flows",
  "Alerta de VIGÍA en {zona}": "VIGÍA alert in {zona}",
  "sí": "yes",
  "no": "no",
  // Momento 1
  "El pronóstico ya pasa el umbral": "The forecast is already above the threshold",
  "La lluvia prevista": "The forecast rain",
  "de lluvia prevista en 48 horas en el distrito. VIGÍA sube la alerta desde {umbral} mm.":
    "of rain forecast in 48 hours in the district. VIGÍA raises the alert from {umbral} mm.",
  "Faltan {n} días para los primeros huaicos del distrito.": "The first debris flows in the district are {n} days away.",
  "Falta 1 día para los primeros huaicos del distrito.": "The first debris flows in the district are 1 day away.",
  "El SENAMHI tiene {aviso} de lluvia. Para VIGÍA todavía no cuenta: cuenta desde el nivel naranja.":
    "SENAMHI has a {aviso} for rain. For VIGÍA it does not count yet: it counts from orange level.",
  "El SENAMHI ya tiene {aviso} de lluvia, que también cuenta.": "SENAMHI already has a {aviso} for rain, which also counts.",
  "Ese día el SENAMHI no tiene aviso de lluvia.": "That day SENAMHI has no rain warning.",
  "Con esa lluvia, VIGÍA habría puesto a {zona} en:": "With that rain, VIGÍA would have put {zona} at:",
  "Por su terreno: índice {n} de 100.": "Because of its terrain: index {n} out of 100.",
  "El pronóstico es el GFS, un modelo global: dice si lloverá en la zona, no cuánto en cada barrio.":
    "The forecast is GFS, a global model: it tells whether it will rain in the area, not how much in each neighbourhood.",
  "Es el primer día que tenemos guardado.": "It is the first day we have stored.",
  "Ver «Mi zona» ese día": "See “My area” that day",
  // Momento 2
  "El SENAMHI pone aviso {color}": "SENAMHI issues a {color} warning",
  "Aviso de lluvia n.º {numero}, emitido el {emitido}. Vigente del {inicio} al {fin}.":
    "Rain warning no. {numero}, issued on {emitido}. In force from {inicio} to {fin}.",
  "Aviso de lluvia vigente del {inicio} al {fin}.": "Rain warning in force from {inicio} to {fin}.",
  "Para VIGÍA el aviso cuenta desde el nivel naranja.": "For VIGÍA the warning counts from orange level.",
  "Ya son dos señales: el aviso y la lluvia prevista ({mm} mm).": "There are now two signals: the warning and the forecast rain ({mm} mm).",
  "Ese día empezaron los huaicos en el distrito, según la prensa y el INDECI.":
    "That day the debris flows began in the district, according to the press and INDECI.",
  "Nivel de {zona} ese día:": "Level of {zona} that day:",
  "Lo que «Mi zona» habría mostrado": "What “My area” would have shown",
  "Es el aviso meteorológico de lluvia. Del aviso de activación de quebradas, el SENAMHI no conserva archivo de 2023.":
    "This is the meteorological rain warning. SENAMHI keeps no 2023 archive of its ravine activation warning.",
  // Momento 3
  "Recreado": "Recreated",
  "Dato real": "Real data",
  "Un vecino envía una foto": "A neighbour sends a photo",
  "Esta parte es recreada: no tenemos reportes de vecinos de 2023.": "This part is recreated: we have no neighbour reports from 2023.",
  "Así habría funcionado «la quebrada avisa» con las reglas de hoy.": "This is how “the ravine warns” would have worked with today's rules.",
  "Dibujo de una quebrada con lodo: no es una foto real": "Drawing of a ravine with mud: not a real photo",
  "Dibujo, no una foto real.": "A drawing, not a real photo.",
  "Parte alta de la {quebrada}, sector {sector}.": "Upper part of {quebrada}, {sector} sector.",
  "Lo que VIGÍA comprueba": "What VIGÍA checks",
  "La IA revisa la foto: {tipo}, {gravedad}.": "The AI checks the photo: {tipo}, {gravedad}.",
  "gravedad alta": "high severity",
  "gravedad media": "medium severity",
  "gravedad baja": "low severity",
  "El punto está junto a un cauce confirmado: {quebrada}.": "The point is next to a confirmed channel: {quebrada}.",
  "Ese día hay {aviso} de lluvia del SENAMHI, que cuenta.": "That day there is a SENAMHI {aviso} for rain, which counts.",
  "Ese día no hay un aviso del SENAMHI que cuente.": "That day there is no SENAMHI warning that counts.",
  "Resultado:": "Result:",
  "Un solo reporte basta porque el SENAMHI tiene aviso ese día.": "A single report is enough because SENAMHI has a warning that day.",
  "Es un aviso de vecino: un reporte con gravedad media o alta.": "It is a neighbour notice: one report with medium or high severity.",
  "Sin aviso del SENAMHI harían falta dos reportes de personas distintas en {min} minutos.":
    "Without a SENAMHI warning it would take two reports from different people within {min} minutes.",
  "Una foto reenviada o una captura no avisa a nadie. Si la IA no puede revisar la foto, tampoco.":
    "A forwarded photo or a screenshot notifies no one. Neither does a photo the AI cannot check.",
  // Momento 4
  "El aviso llega aguas abajo": "The notice travels downstream",
  "VIGÍA avisa a los vecinos suscritos de los sectores por donde sigue la quebrada.":
    "VIGÍA notifies subscribed neighbours in the sectors the ravine runs through.",
  "Por dónde sigue el cauce": "Where the channel goes",
  "Reporte del vecino": "Neighbour's report",
  "parte alta": "upper part",
  "tu zona": "your area",
  "mensaje de ejemplo": "example message",
  "aquí termina el recorrido": "the route ends here",
  "Los kilómetros son distancia por el cauce, no tiempo de llegada. VIGÍA no calcula cuánto tarda un huaico.":
    "Kilometres are distance along the channel, not arrival time. VIGÍA does not estimate how long a debris flow takes.",
  "El mensaje que habría llegado por Telegram a {sector}": "The message that would have reached {sector} on Telegram",
  "El bot escribe en español.": "The bot writes in Spanish.",
  "{zona} no está aguas abajo de esta quebrada: no habría recibido este mensaje.":
    "{zona} is not downstream of this ravine: it would not have received this message.",
  "Ver el recorrido en el mapa": "See the route on the map",
  "Solo llega a quien se suscribió en Telegram. El reporte queda en el mapa como «no verificado».":
    "It only reaches people who subscribed on Telegram. The report stays on the map as “unverified”.",
  // Momento 5
  "Qué habría cambiado": "What would have changed",
  "días seguidos con la alerta de VIGÍA subida: del {desde} al {hasta}.":
    "days in a row with the VIGÍA alert raised: from {desde} to {hasta}.",
  "días con la alerta de VIGÍA subida, entre el {desde} y el {hasta}.":
    "days with the VIGÍA alert raised, between {desde} and {hasta}.",
  "{n} de {total}": "{n} of {total}",
  "días con huaicos en el distrito tenían la alerta subida.": "days with debris flows in the district had the alert raised.",
  "sin aviso del SENAMHI": "with no SENAMHI warning",
  "con {aviso} del SENAMHI, que no cuenta,": "with a SENAMHI {aviso}, which does not count,",
  "Hubo huaicos {aviso} y con {mm} mm previstos, bajo el umbral. VIGÍA no lo habría anticipado.":
    "There were debris flows {aviso} and with {mm} mm forecast, below the threshold. VIGÍA would not have anticipated it.",
  "Para un día así existe «la quebrada avisa»: depende de que un vecino aguas arriba envíe su foto.":
    "“The ravine warns” exists for a day like that: it depends on a neighbour upstream sending a photo.",
  "Qué es real y qué no": "What is real and what is not",
  "Real: el pronóstico de lluvia (GFS) y los avisos de lluvia del SENAMHI de esos días.":
    "Real: the rain forecast (GFS) and the SENAMHI rain warnings of those days.",
  "Recreado: el reporte del vecino y el mensaje de Telegram.": "Recreated: the neighbour's report and the Telegram message.",
  "No sabemos qué quebrada se activó cada día. Los días con huaicos, del {desde} al {hasta}, salen de la prensa y el INDECI.":
    "We do not know which ravine was active each day. The days with debris flows, {desde} to {hasta}, come from the press and INDECI.",
  "El mapa de riesgo es el de hoy. Los umbrales (lluvia de {mm} mm y aviso naranja) los eligió el equipo: no están calibrados.":
    "The risk map is today's. The thresholds ({mm} mm of rain and orange warning) were chosen by the team: they are not calibrated.",
  "Salir y ver mi zona de hoy": "Exit and see my area today",
  "Volver al momento 1": "Back to step 1",
});

(() => {
  const escena = document.getElementById("escena"), selector = document.getElementById("rep-dia");
  if (!escena || !selector) return;
  const svg = trazos => `<svg viewBox="0 0 24 24" aria-hidden="true">${trazos}</svg>`;
  const ICONO = {
    revivir: svg(`<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4.5v4h4"/><path d="M12 8.2v4.3l2.8 1.7"/>`),
    bien: svg(`<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.3 2.5 2.5 4.9-5.3"/>`),
    mapa: svg(`<path d="M4 6.5 9.5 4l5 2.5L20 4v13.5L14.5 20l-5-2.5L4 20z"/><path d="M9.5 4v13.5M14.5 6.5V20"/>`),
    casa: svg(`<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v9h11v-9"/><path d="M10 19v-5h4v5"/>`),
    atras: svg(`<path d="M15 5l-7 7 7 7"/>`),
    adelante: svg(`<path d="m9 5 7 7-7 7"/>`),
  };
  const CLAVES = ["lluvia", "aviso", "foto", "aguas_abajo", "balance"];
  const NOMBRES = [t("Lluvia"), t("Aviso"), t("Foto"), t("Aguas abajo"), t("Balance")];
  const TOTAL = CLAVES.length;
  const GRAVEDAD = { baja: t("gravedad baja"), media: t("gravedad media"), alta: t("gravedad alta") };

  let datos = null;        // la respuesta de /api/simulacion/yaku para la zona elegida
  let deQuien = null;      // de qué zona son esos datos ("" = ninguna elegida)
  let momento = 0;         // de 0 a 4
  let enMarcha = false;    // la simulación guiada está en marcha (con la hoja abierta o plegada)
  let abierta = false;     // la hoja está a la vista
  let yo = false;          // el cambio de vista o de día lo está haciendo este archivo
  let diaTocado = "";      // día elegido en la línea de tiempo ("" = el del momento)
  let tapados = [];        // lo que quedó debajo de la hoja y por eso no recibe el teclado ni el lector de pantalla

  // "2023-03-13" -> "13 mar"; un momento con hora ("2023-03-12T00:00:00-05:00") también
  const diaCorto = f => f ? fechaCorta(f.slice(0, 10)).replace(/ \d{4}$/, "") : "";
  const zonaElegida = () => VIGIA.leer("vigia_mi_sector")?.id || "";
  const etq = (texto, clase = "") => `<span class="etq ${clase}">${esc(texto)}</span>`;
  const RECREADO = () => etq(t("Recreado"), "sim");
  const REAL = () => etq(t("Dato real"), "hueca yaku-real");
  const chip = (nivel, numero) => `<p class="yaku-nivel" style="--c:${colorNivel(nivel)}"><span class="yaku-chip">${esc(ds(nivel))}</span>
    <small>${t("nivel {n} de {total}", { n: numero, total: datos.niveles_posibles.length })}</small></p>`;
  const sinEtiquetas = html => String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

  // ----- La hoja de la guía y el botón de la barra -----
  const hoja = document.createElement("section");
  hoja.id = "yaku";
  hoja.className = "yaku";
  hoja.hidden = true;
  hoja.setAttribute("aria-label", t("Simulación guiada: revive el ciclón Yaku"));
  hoja.innerHTML = `
    <div class="yaku-franja" role="status"><span></span><button type="button" data-yaku="salir">${t("Salir")}</button></div>
    <div class="yaku-cuerpo"><div class="yaku-ancho">
      <header class="yaku-cabeza">
        <span class="rotulo">${t("Revive el ciclón Yaku · marzo de 2023")}</span>
        <ol class="yaku-pasos" aria-label="${t("Los cinco momentos")}">${NOMBRES.map((nombre, i) =>
          `<li><button type="button" data-ir="${i}"><b class="dato">${i + 1}</b><span>${esc(nombre)}</span></button></li>`).join("")}</ol>
      </header>
      <div class="yaku-titulo"></div>
      <figure class="yaku-linea"></figure>
      <article class="yaku-texto" aria-live="polite"></article>
    </div></div>
    <footer class="yaku-pie">
      <button type="button" class="boton secundario" data-yaku="anterior">${ICONO.atras}<span>${t("Anterior")}</span></button>
      <span class="dato yaku-cuenta"></span>
      <button type="button" class="boton" data-yaku="siguiente"><span></span>${ICONO.adelante}</button>
    </footer>`;
  escena.appendChild(hoja);
  const por = selectorCss => hoja.querySelector(selectorCss);

  const boton = document.createElement("button");
  boton.type = "button";
  boton.id = "yaku-boton";
  boton.hidden = true;
  boton.setAttribute("aria-haspopup", "dialog");
  boton.title = t("Revive el ciclón Yaku: simulación guiada de marzo de 2023");
  boton.setAttribute("aria-label", t("Revive el ciclón Yaku: simulación guiada de marzo de 2023"));
  boton.innerHTML = `${ICONO.revivir}<span class="largo">${t("Revive el ciclón Yaku")}</span><span class="corto">${t("Ciclón Yaku")}</span><span class="minimo">Yaku</span>`;
  selector.after(boton);
  boton.onclick = () => enMarcha ? mostrar() : abrir();

  // El botón aparece cuando la página ya tiene los días de la Repetición (los pide index.html): sin ellos no hay simulación
  const selectorListo = new Promise(listo => {
    const desde = Date.now();
    const mirar = setInterval(() => {
      const ya = typeof selector.onchange === "function" && selector.options.length > 1;
      if (ya || Date.now() - desde > 20000) { clearInterval(mirar); listo(ya); }
    }, 150);
  });
  selectorListo.then(ya => {
    if (!ya) return;
    document.body.classList.add("con-yaku");        // la lista de fechas deja de verse (web/yaku.css)
    boton.hidden = false;
  });

  // ----- Datos -----
  async function pedir() {
    const zona = zonaElegida();
    if (datos && deQuien === zona) return datos;
    const r = await fetch(`/api/simulacion/yaku?sector_id=${encodeURIComponent(zona)}`).then(x => x.ok ? x.json() : null).catch(() => null);
    if (r?.hay_dato) { datos = r; deQuien = zona; }
    return r?.hay_dato ? r : null;
  }

  // Pone el día en toda la página con el mecanismo de siempre (index.html). "" = hoy
  function ponerDia(fecha) {
    if (fechaSim === fecha || typeof selector.onchange !== "function") return;
    if (fecha && ![...selector.options].some(o => o.value === fecha)) return;
    yo = true;
    selector.value = fecha;
    selector.onchange();
    yo = false;
  }

  // ----- Abrir, plegar y salir -----
  async function abrir(n = 0) {
    VIGIA.callar();
    const [d, ya] = await Promise.all([pedir(), selectorListo]);
    if (!d || !ya) { avisar(t("No se pudo abrir la simulación. Revisa la conexión y vuelve a intentarlo.")); return; }
    enMarcha = true;
    momento = Math.max(0, Math.min(TOTAL - 1, n));
    diaTocado = "";
    mostrar();
  }

  function mostrar() {
    if (!datos) return;
    abierta = true;
    hoja.hidden = false;
    document.body.classList.add("yaku-abierta");
    boton.setAttribute("aria-pressed", "true");
    tapados = [...escena.children].filter(el => el !== hoja);
    tapados.forEach(el => { el.inert = true; });
    pintar();
  }

  const soltar = () => { tapados.forEach(el => { el.inert = false; }); tapados = []; };

  // Deja ver la página en ese día (Mi zona, el mapa): la franja amarilla trae "Volver a la guía" y "Salir"
  function plegar(vista) {
    abierta = false;
    hoja.hidden = true;
    document.body.classList.remove("yaku-abierta");
    VIGIA.callar();
    soltar();
    yo = true;
    irA(vista || document.body.dataset.vista, vista ? {} : { historial: false });      // irA vuelve a poner "inert" donde toca
    yo = false;
    decorar();
  }

  // Termina la simulación: no se toca el día (ya volvió a hoy o lo hará quien llama)
  function cerrar() {
    const estabaAbierta = abierta;
    enMarcha = abierta = false;
    diaTocado = "";
    hoja.hidden = true;
    document.body.classList.remove("yaku-abierta");
    boton.setAttribute("aria-pressed", "false");
    VIGIA.callar();
    document.querySelectorAll(".yaku-volver").forEach(b => b.remove());
    document.querySelectorAll(".sim-franja > button").forEach(b => { b.textContent = t("Volver a hoy"); });
    if (estabaAbierta) { soltar(); yo = true; irA(document.body.dataset.vista, { historial: false }); yo = false; }
  }

  function salir() {
    const estaba = enMarcha;
    cerrar();
    ponerDia("");
    if (estaba && typeof pintarRecorrido === "function") pintarRecorrido(null);
  }

  // Con la guía plegada, las franjas amarillas de la página ("Mi zona", copiloto y el cartel del mapa) dicen
  // "Simulación · fecha" y traen los dos botones. index.html las vuelve a escribir en cada cambio de día
  function decorar() {
    if (!enMarcha || !fechaSim) return;
    const texto = t("SIMULACIÓN · {fecha}", { fecha: fechaCorta(fechaSim) });
    const volver = () => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "yaku-volver";
      b.textContent = t("Volver a la guía");
      b.onclick = mostrar;
      return b;
    };
    document.querySelectorAll(".sim-franja").forEach(franja => {
      franja.firstElementChild.textContent = texto;
      if (!franja.querySelector(".yaku-volver")) franja.insertBefore(volver(), franja.lastElementChild);
      franja.lastElementChild.textContent = t("Salir");          // su botón ya vuelve a hoy: aquí eso es salir
    });
    const cartel = document.getElementById("cartel");
    if (cartel) {
      cartel.textContent = texto + " ";
      const fuera = document.createElement("button");
      fuera.type = "button";
      fuera.textContent = t("Salir");
      fuera.onclick = salir;
      cartel.append(volver(), fuera);
    }
  }

  // ----- La línea de tiempo: la lluvia prevista de los 14 días frente al umbral, el aviso y los días con huaicos -----
  const letraDe = color => color.startsWith("sin") ? "" : t(color)[0].toUpperCase();
  function lecturaDe(d) {
    const partes = [`<b>${esc(diaCorto(d.fecha))}</b>`,
      `<span class="dato">${mm(d.mm_distrito_maximo)} mm</span> (${d.detonante_por_lluvia ? t("pasa el umbral") : t("no llega al umbral")})`,
      esc(textoAvisoLluvia(d.aviso_senamhi))];
    if (d.hubo_huaicos) partes.push(t("hubo huaicos en el distrito"));
    partes.push(t("en {zona}: {nivel}", { zona: esc(datos.zona.nombre), nivel: `<b style="color:${colorNivel(d.nivel_alerta)}">${esc(ds(d.nivel_alerta))}</b>` }));
    return partes.join(" · ");
  }
  function pintarLinea() {
    const dias = datos.dias, umbral = datos.umbral_mm, delMomento = datos.momentos[CLAVES[momento]].fecha;
    const tope = Math.max(umbral * 2, ...dias.map(d => d.mm_distrito_maximo));
    const elegido = diaTocado || delMomento;
    const colores = [...new Set(dias.map(d => d.aviso_senamhi).filter(c => !c.startsWith("sin")))];
    const caja = por(".yaku-linea");
    caja.innerHTML = `
      <figcaption><span class="rotulo">${t("Lluvia prevista en 48 horas, día por día")}</span><span class="dato">${t("mm · máximo en el distrito")}</span></figcaption>
      <div class="yaku-dias" role="group" aria-label="${t("Los 14 días guardados de marzo de 2023. Toca un día para ver sus datos.")}"
           style="--u:${(umbral / tope).toFixed(3)}; --n:${dias.length}">
        <span class="yaku-umbral" aria-hidden="true"><i class="dato">${t("umbral {mm} mm", { mm: mm(umbral) })}</i></span>
        ${dias.map(d => `<button type="button" class="yaku-dia${d.detonante_por_lluvia ? " pasa" : ""}${d.fecha === delMomento ? " del-momento" : ""}"
            data-fecha="${d.fecha}" aria-pressed="${d.fecha === elegido}" aria-label="${esc(sinEtiquetas(lecturaDe(d)))}">
          <span class="pista"><i style="--v:${(d.mm_distrito_maximo / tope * 100).toFixed(1)}%"></i></span>
          <span class="aviso" data-color="${esc(d.aviso_senamhi.split(" ")[0])}">${esc(letraDe(d.aviso_senamhi)) || "·"}</span>
          <span class="huaico">${d.hubo_huaicos ? "●" : ""}</span>
          <span class="num dato">${+d.fecha.slice(8, 10)}</span></button>`).join("")}
      </div>
      <p class="yaku-lectura" aria-live="polite"></p>
      <p class="nota yaku-leyenda">${t("Barra naranja: pasa el umbral.")}
        ${t("Letra: aviso de lluvia del SENAMHI ({letras}).", { letras: colores.map(c => `${letraDe(c)} = ${t(c)}`).join(", ") })}
        ${t("Punto: día con huaicos en el distrito.")}</p>
      <details class="yaku-clave"><summary>${t("Ver los 14 días en una tabla")}</summary>
        <p class="nota">${t("Los días con huaicos salen de la prensa y el INDECI: no sabemos qué quebrada se activó cada día.")}</p>
        <div class="yaku-tabla"><table>
          <thead><tr><th>${t("Día")}</th><th>${t("Lluvia prevista")}</th><th>${t("Aviso del SENAMHI")}</th><th>${t("Huaicos")}</th>
            <th>${t("Alerta de VIGÍA en {zona}", { zona: esc(datos.zona.nombre) })}</th></tr></thead>
          <tbody>${dias.map(d => `<tr><td>${esc(diaCorto(d.fecha))}</td><td class="dato">${mm(d.mm_distrito_maximo)} mm</td>
            <td>${esc(textoAvisoLluvia(d.aviso_senamhi))}</td><td>${d.hubo_huaicos ? t("sí") : t("no")}</td><td>${esc(ds(d.nivel_alerta))}</td></tr>`).join("")}</tbody>
        </table></div></details>`;
    const lectura = caja.querySelector(".yaku-lectura");
    const leer = fecha => {
      const d = dias.find(x => x.fecha === fecha);
      lectura.innerHTML = lecturaDe(d) + (fecha === delMomento ? ""
        : ` <button type="button" class="enlace" data-ver="${fecha}">${t("Ver este día en «Mi zona»")}</button>`);
      const ver = lectura.querySelector("[data-ver]");
      if (ver) ver.onclick = () => { ponerDia(fecha); plegar("zona"); };
      caja.querySelectorAll(".yaku-dia").forEach(b => b.setAttribute("aria-pressed", b.dataset.fecha === fecha));
    };
    leer(elegido);
    caja.querySelectorAll(".yaku-dia").forEach(b => {
      b.onclick = () => { diaTocado = b.dataset.fecha === delMomento ? "" : b.dataset.fecha; leer(b.dataset.fecha); };
      // Con ratón basta pasar por encima; al salir vuelve el día elegido
      b.onmouseenter = () => { if (matchMedia("(hover: hover)").matches) leer(b.dataset.fecha); };
      b.onmouseleave = () => { if (matchMedia("(hover: hover)").matches) leer(diaTocado || delMomento); };
    });
  }

  // ----- Los cinco momentos. Cada uno devuelve { titulo, html, activar(caja) } -----
  const notaDeZona = () => datos.zona.elegida ? ""
    : `<p class="nota">${t("Ejemplo con {zona}. Elige tu zona en «Mi zona» para verlo con la tuya.", { zona: esc(datos.zona.nombre) })}</p>`;
  const verMiZona = () => `<p><button type="button" class="boton secundario" data-yaku="ver-zona">${ICONO.casa}${t("Ver «Mi zona» ese día")}</button></p>`;

  const MOMENTOS = {
    lluvia(m) {
      const z = datos.zona, n = m.dias_antes_de_los_huaicos;
      const aviso = m.aviso_senamhi.startsWith("sin") ? t("Ese día el SENAMHI no tiene aviso de lluvia.")
        : m.detonante_por_aviso ? t("El SENAMHI ya tiene {aviso} de lluvia, que también cuenta.", { aviso: esc(textoAvisoLluvia(m.aviso_senamhi)) })
        : t("El SENAMHI tiene {aviso} de lluvia. Para VIGÍA todavía no cuenta: cuenta desde el nivel naranja.", { aviso: esc(textoAvisoLluvia(m.aviso_senamhi)) });
      return {
        titulo: m.detonante_por_lluvia ? t("El pronóstico ya pasa el umbral") : t("La lluvia prevista"),
        html: `<p class="yaku-cifra${m.detonante_por_lluvia ? " pasa" : ""}"><b class="dato">${mm(m.mm_distrito_maximo)} mm</b>
            <span>${t("de lluvia prevista en 48 horas en el distrito. VIGÍA sube la alerta desde {umbral} mm.", { umbral: mm(datos.umbral_mm) })}</span></p>
          ${n > 0 ? `<p>${n === 1 ? t("Falta 1 día para los primeros huaicos del distrito.") : t("Faltan {n} días para los primeros huaicos del distrito.", { n })}</p>` : ""}
          <p>${aviso}</p>
          <p class="yaku-antes">${t("Con esa lluvia, VIGÍA habría puesto a {zona} en:", { zona: `<b>${esc(z.nombre)}</b>` })}</p>
          ${chip(m.nivel_alerta, m.numero_de_nivel)}
          <p>${t("Por su terreno: índice {n} de 100.", { n: z.indice })}</p>
          ${verMiZona()}
          <p class="nota">${t("El pronóstico es el GFS, un modelo global: dice si lloverá en la zona, no cuánto en cada barrio.")}
            ${m.es_el_primer_dia_guardado ? t("Es el primer día que tenemos guardado.") : ""}</p>
          ${notaDeZona()}`,
      };
    },

    aviso(m) {
      const z = datos.zona;
      const vigencia = m.inicio && m.fin ? (m.numero_de_aviso && m.emitido
        ? t("Aviso de lluvia n.º {numero}, emitido el {emitido}. Vigente del {inicio} al {fin}.",
            { numero: m.numero_de_aviso, emitido: esc(diaCorto(m.emitido)), inicio: esc(diaCorto(m.inicio)), fin: esc(diaCorto(m.fin)) })
        : t("Aviso de lluvia vigente del {inicio} al {fin}.", { inicio: esc(diaCorto(m.inicio)), fin: esc(diaCorto(m.fin)) })) : "";
      return {
        titulo: t("El SENAMHI pone aviso {color}", { color: t(m.color) }),
        html: `<p>${vigencia} ${REAL()}</p>
          <p>${t("Para VIGÍA el aviso cuenta desde el nivel naranja.")}
            ${m.detonante_por_lluvia ? t("Ya son dos señales: el aviso y la lluvia prevista ({mm} mm).", { mm: mm(m.mm_distrito_maximo) }) : ""}</p>
          ${m.fecha === datos.momentos.lluvia.primer_dia_con_huaicos ? `<p>${t("Ese día empezaron los huaicos en el distrito, según la prensa y el INDECI.")}</p>` : ""}
          <p class="yaku-antes">${t("Nivel de {zona} ese día:", { zona: `<b>${esc(z.nombre)}</b>` })}</p>
          ${chip(m.nivel_alerta, m.numero_de_nivel)}
          ${m.acciones.length ? `<section class="yaku-caja">
            <span class="rotulo"><span>${t("Lo que «Mi zona» habría mostrado")}</span><span>${t("texto oficial")}</span></span>
            ${m.momento ? `<p class="yaku-oficial" lang="es">${esc(m.momento)}</p>` : ""}
            <ul lang="es">${m.acciones.map(paso => `<li>${esc(paso)}</li>`).join("")}</ul>
            <p class="nota">${VIGIA.idioma === "es" ? "" : t("Es el texto oficial de gob.pe, tal como se publicó (en español).") + " "}${t("Fuente:")}
              <a href="${esc(m.que_hacer_url)}" target="_blank" rel="noopener" lang="es">${esc(m.que_hacer_fuente)}</a></p></section>` : ""}
          ${verMiZona()}
          <p class="nota">${t("Es el aviso meteorológico de lluvia. Del aviso de activación de quebradas, el SENAMHI no conserva archivo de 2023.")}</p>
          ${notaDeZona()}`,
      };
    },

    foto(m) {
      if (!m.hay_dato) return { titulo: t("Un vecino envía una foto"), html: `<p>${RECREADO()}</p>` };
      const color = { "alerta comunitaria": PALETA.alertaComunitaria, "aviso de vecino": PALETA.avisoVecino }[m.nivel_del_aviso] || "var(--aviso)";
      return {
        titulo: t("Un vecino envía una foto"),
        html: `<p>${RECREADO()} ${t("Esta parte es recreada: no tenemos reportes de vecinos de 2023.")}
            ${t("Así habría funcionado «la quebrada avisa» con las reglas de hoy.")}</p>
          <figure class="yaku-foto">
            <svg viewBox="0 0 320 150" role="img" aria-label="${t("Dibujo de una quebrada con lodo: no es una foto real")}" preserveAspectRatio="xMidYMid slice">
              <path class="cerro" d="M0 96 58 38l34 30 40-48 46 52 38-30 44 40 60-34v102H0z"/>
              <path class="cerro lejos" d="M0 60 40 30l30 22 52-40 40 36 60-30 50 34 48-22"/>
              <path class="lodo" d="M150 44c-10 22 14 30 4 50s-30 26-22 56h74c-10-26 10-38 4-56s-30-26-34-50z"/>
              <path class="piedras" d="M146 96l7-5 7 6-5 6zM176 118l8-4 6 7-7 5zM152 132l6-4 6 5-5 5z"/>
              <path class="casas" d="M30 124v-16l14-10 14 10v16zM232 128v-18l16-11 16 11v18zM272 132v-13l11-8 11 8v13z"/>
            </svg>
            <figcaption>${t("Dibujo, no una foto real.")}
              ${t("Parte alta de la {quebrada}, sector {sector}.", { quebrada: esc(m.quebrada), sector: esc(m.punto.sector || "") })}</figcaption>
          </figure>
          <span class="rotulo">${t("Lo que VIGÍA comprueba")}</span>
          <ol class="yaku-comprueba">
            <li>${ICONO.bien}<span>${t("La IA revisa la foto: {tipo}, {gravedad}.", { tipo: t(m.foto.tipo), gravedad: GRAVEDAD[m.foto.gravedad] || esc(m.foto.gravedad) })} ${RECREADO()}</span></li>
            <li>${ICONO.bien}<span>${t("El punto está junto a un cauce confirmado: {quebrada}.", { quebrada: esc(m.quebrada) })} ${REAL()}</span></li>
            <li>${ICONO.bien}<span>${m.con_aviso_senamhi ? t("Ese día hay {aviso} de lluvia del SENAMHI, que cuenta.", { aviso: esc(textoAvisoLluvia(m.aviso_senamhi)) })
                                                         : t("Ese día no hay un aviso del SENAMHI que cuente.")} ${REAL()}</span></li>
          </ol>
          <p class="yaku-resultado" style="--c:${color}">${t("Resultado:")} <span class="yaku-chip">${esc(ds(m.nivel_del_aviso))}</span></p>
          <p>${m.con_aviso_senamhi ? t("Un solo reporte basta porque el SENAMHI tiene aviso ese día.") : t("Es un aviso de vecino: un reporte con gravedad media o alta.")}
            ${t("Sin aviso del SENAMHI harían falta dos reportes de personas distintas en {min} minutos.", { min: m.reglas.minutos_segundo_reporte })}</p>
          <p class="nota">${t("Una foto reenviada o una captura no avisa a nadie. Si la IA no puede revisar la foto, tampoco.")}</p>`,
      };
    },

    aguas_abajo(m) {
      if (!m.hay_dato) return { titulo: t("El aviso llega aguas abajo"), html: `<p>${RECREADO()}</p>` };
      const z = datos.zona;
      return {
        titulo: t("El aviso llega aguas abajo"),
        html: `<p>${t("VIGÍA avisa a los vecinos suscritos de los sectores por donde sigue la quebrada.")}</p>
          <span class="rotulo"><span>${t("Por dónde sigue el cauce")}</span><span>${esc(m.quebrada)}</span></span>
          <ol class="yaku-ruta">
            <li class="origen"><span><b>${t("Reporte del vecino")}</b> · ${t("parte alta")} ${RECREADO()}</span><span class="dato">0 km</span></li>
            ${m.sectores.map(s => `<li${s.recibe_el_mensaje ? ' class="destino"' : ""}><span>${esc(s.nombre)}
                ${s.es_la_zona ? etq(t("tu zona"), "hueca yaku-real") : s.recibe_el_mensaje ? etq(t("mensaje de ejemplo"), "hueca yaku-real") : ""}</span>
              <span class="dato">${mm(s.km_por_el_cauce)} km</span></li>`).join("")}
            ${m.desemboca_en ? `<li class="rio"><span><b>${esc(m.desemboca_en)}</b> · ${t("aquí termina el recorrido")}</span>
              <span class="dato">${mm(m.largo_del_recorrido_km)} km</span></li>` : ""}
          </ol>
          <p class="nota">${t("Los kilómetros son distancia por el cauce, no tiempo de llegada. VIGÍA no calcula cuánto tarda un huaico.")}</p>
          <p><button type="button" class="boton secundario" data-yaku="ver-mapa">${ICONO.mapa}${t("Ver el recorrido en el mapa")}</button></p>
          <span class="rotulo"><span>${t("El mensaje que habría llegado por Telegram a {sector}", { sector: esc(m.destino.nombre) })}</span></span>
          <div class="yaku-mensaje" lang="es">${esc(m.mensaje)}</div>
          <p class="nota">${RECREADO()} ${VIGIA.idioma === "es" ? "" : t("El bot escribe en español.") + " "}
            ${z.elegida && !m.la_zona_esta_aguas_abajo ? t("{zona} no está aguas abajo de esta quebrada: no habría recibido este mensaje.", { zona: esc(z.nombre) }) + " " : ""}
            ${t("Solo llega a quien se suscribió en Telegram. El reporte queda en el mapa como «no verificado».")}</p>`,
      };
    },

    balance(m) {
      const con = m.dias_con_detonante, huaicos = m.dias_con_huaicos;
      const fila = (cifra, texto, clase = "") => `<li class="${clase}"><b class="dato">${cifra}</b><span>${texto}</span></li>`;
      return {
        titulo: t("Qué habría cambiado"),
        html: `<ul class="yaku-balance">
            ${con.cuantos ? fila(con.cuantos, con.seguidos
                ? t("días seguidos con la alerta de VIGÍA subida: del {desde} al {hasta}.", { desde: esc(diaCorto(con.desde)), hasta: esc(diaCorto(con.hasta)) })
                : t("días con la alerta de VIGÍA subida, entre el {desde} y el {hasta}.", { desde: esc(diaCorto(con.desde)), hasta: esc(diaCorto(con.hasta)) })) : ""}
            ${huaicos.cuantos ? fila(t("{n} de {total}", { n: m.huaicos_con_detonante, total: huaicos.cuantos }),
                t("días con huaicos en el distrito tenían la alerta subida.")) : ""}
            ${m.no_anticipados.map(d => fila(esc(diaCorto(d.fecha)),
                t("Hubo huaicos {aviso} y con {mm} mm previstos, bajo el umbral. VIGÍA no lo habría anticipado.",
                  { aviso: d.aviso_senamhi.startsWith("sin") ? t("sin aviso del SENAMHI")
                      : t("con {aviso} del SENAMHI, que no cuenta,", { aviso: esc(textoAvisoLluvia(d.aviso_senamhi)) }), mm: mm(d.mm_distrito_maximo) }),
                "fallo")).join("")}
          </ul>
          ${m.no_anticipados.length ? `<p>${t("Para un día así existe «la quebrada avisa»: depende de que un vecino aguas arriba envíe su foto.")}</p>` : ""}
          <section class="yaku-caja">
            <span class="rotulo">${t("Qué es real y qué no")}</span>
            <ul>
              <li>${t("Real: el pronóstico de lluvia (GFS) y los avisos de lluvia del SENAMHI de esos días.")}</li>
              <li>${t("Recreado: el reporte del vecino y el mensaje de Telegram.")}</li>
              ${huaicos.cuantos ? `<li>${t("No sabemos qué quebrada se activó cada día. Los días con huaicos, del {desde} al {hasta}, salen de la prensa y el INDECI.",
                { desde: esc(diaCorto(huaicos.desde)), hasta: esc(diaCorto(huaicos.hasta)) })}</li>` : ""}
              <li>${t("El mapa de riesgo es el de hoy. Los umbrales (lluvia de {mm} mm y aviso naranja) los eligió el equipo: no están calibrados.", { mm: mm(datos.umbral_mm) })}</li>
            </ul>
          </section>
          <div class="yaku-final">
            <button type="button" class="boton" data-yaku="terminar">${ICONO.casa}${t("Salir y ver mi zona de hoy")}</button>
            <button type="button" class="boton secundario" data-ir="0">${t("Volver al momento 1")}</button>
          </div>
          <p class="nota"><a href="/como-funciona">${t("Cómo funciona la IA y cuáles son sus límites")}</a></p>`,
      };
    },
  };

  // ----- Pintar el momento que toca -----
  function pintar() {
    const clave = CLAVES[momento], m = datos.momentos[clave];
    diaTocado = "";
    VIGIA.callar();
    ponerDia(m.fecha);
    por(".yaku-franja span").innerHTML = `<b>${t("SIMULACIÓN · {fecha}", { fecha: esc(fechaCorta(m.fecha)) })}</b><i> · ${t("no es la situación actual")}</i>`;
    hoja.querySelectorAll(".yaku-pasos button").forEach((b, i) => {
      b.setAttribute("aria-current", i === momento ? "step" : "false");
      b.classList.toggle("hecho", i < momento);
    });
    pintarLinea();
    const pieza = MOMENTOS[clave](m), titulo = por(".yaku-titulo"), caja = por(".yaku-texto");
    // La línea de tiempo va arriba cuando el momento habla de la lluvia o del aviso; en los del reporte, debajo del texto
    (clave === "foto" || clave === "aguas_abajo" ? caja : titulo).after(por(".yaku-linea"));
    titulo.innerHTML = `<div><span class="dato yaku-cuando">${t("Momento {n} de {total}", { n: momento + 1, total: TOTAL })} · ${esc(fechaCorta(m.fecha))}</span>
      <h2 tabindex="-1">${esc(pieza.titulo)}</h2></div>`;
    caja.innerHTML = pieza.html;
    // "Escuchar": el título y el texto del momento, sin las listas que están solo en español cuando la página va en inglés
    if (VIGIA.hayVoz) titulo.appendChild(botonOir(() => {
      const copia = caja.cloneNode(true);
      copia.querySelectorAll("button, svg, .etq, a, figure svg").forEach(x => x.remove());
      if (VIGIA.idioma !== "es") copia.querySelectorAll('[lang="es"]').forEach(x => x.remove());
      copia.querySelectorAll("p, li, figcaption, .rotulo, .yaku-mensaje").forEach(x => x.append(". "));
      return `${pieza.titulo}. ${copia.textContent.replace(/\s+/g, " ").replace(/([.:;!?])\s*\.(\s|$)/g, "$1 ").trim()}`;
    }));
    por(".yaku-cuenta").textContent = `${momento + 1} / ${TOTAL}`;
    por('[data-yaku="anterior"]').disabled = momento === 0;
    por('[data-yaku="siguiente"] span').textContent = momento === TOTAL - 1 ? t("Terminar") : t("Siguiente");
    por(".yaku-cuerpo").scrollTop = 0;
    titulo.querySelector("h2").focus({ preventScroll: true });
  }

  function irAlMomento(n) {
    momento = Math.max(0, Math.min(TOTAL - 1, n));
    pintar();
  }

  // Momento 4: el recorrido de verdad en el mapa, con el punto del reporte recreado
  function verEnElMapa() {
    const m = datos.momentos.aguas_abajo;
    if (!m.hay_dato) return;
    ponerDia(m.fecha);
    plegar("mapa");
    const dibujar = () => {
      if (!enMarcha || fechaSim !== m.fecha) return;
      if (esCelular()) abrirPanel(null);
      document.querySelectorAll(".maplibregl-popup").forEach(g => g.remove());
      pintarRecorrido(m.para_el_mapa);
      new maplibregl.Popup({ closeOnClick: false, offset: 10 }).setLngLat([m.punto.lon, m.punto.lat])
        .setHTML(`<b>${t("Reporte del vecino")}</b> ${RECREADO()}<br>${t("parte alta")} · ${esc(m.quebrada)}`).addTo(mapa);
      const limites = new maplibregl.LngLatBounds();
      m.recorrido.coordinates.forEach(c => limites.extend(c));
      mapa.fitBounds(limites, alVolar({ padding: margen(70), maxZoom: 15 }));
    };
    if (mapa.getSource("recorrido")) dibujar(); else mapa.once("load", dibujar);
  }

  // ----- Botones de la hoja -----
  hoja.addEventListener("click", e => {
    const b = e.target.closest("[data-yaku], [data-ir]");
    if (!b || b.disabled) return;
    if (b.dataset.ir != null) return irAlMomento(+b.dataset.ir);
    const accion = b.dataset.yaku;
    if (accion === "salir") salir();
    else if (accion === "anterior") irAlMomento(momento - 1);
    else if (accion === "siguiente") { if (momento === TOTAL - 1) terminar(); else irAlMomento(momento + 1); }
    else if (accion === "terminar") terminar();
    else if (accion === "ver-zona") plegar("zona");
    else if (accion === "ver-mapa") verEnElMapa();
  });
  function terminar() {
    salir();
    yo = true;
    irA("zona");
    yo = false;
  }
  // Flechas del teclado para pasar de momento (si no se está escribiendo ni hay un diálogo abierto)
  document.addEventListener("keydown", e => {
    if (!abierta || e.altKey || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]")) return;
    if (e.key === "ArrowRight" && momento < TOTAL - 1) irAlMomento(momento + 1);
    else if (e.key === "ArrowLeft" && momento > 0) irAlMomento(momento - 1);
  });

  // ----- Lo que pasa fuera de este archivo -----
  // Cambió el día: si se volvió a hoy (el botón de la franja amarilla), la guía se cierra; si no, las franjas se
  // vuelven a escribir (index.html acaba de ponerles su texto de siempre)
  document.addEventListener("vigia:dia", () => {
    if (!enMarcha) return;
    if (!fechaSim) cerrar(); else decorar();
  });
  // Se cambió de vista con la navegación mientras la hoja estaba abierta: se pliega para dejar ver esa vista
  document.addEventListener("vigia:vista", () => { if (abierta && !yo) plegar(); });
  // Otra zona elegida: los datos de la guía son de la zona anterior
  document.addEventListener("vigia:zona", () => {
    datos = enMarcha ? datos : null;
    if (enMarcha && deQuien !== zonaElegida()) pedir().then(d => { if (d && abierta) pintar(); });
  });

  window.YAKU = { abrir: () => abrir(0), salir, activa: () => enMarcha };
})();
