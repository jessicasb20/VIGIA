/* VIGÍA · "Prepárate en 5 pasos" y la bienvenida de la primera vez.

   Es la forma de poner la recomendación en práctica: elegir la zona, entender el nivel, armar el plan familiar,
   activar los avisos por Telegram y aprender a reportar. Es una vista más (<body data-vista="preparate">, enlace
   #preparate), sin botón propio en la navegación: se llega desde la bienvenida y desde la tarjeta
   "Tu preparación" de Mi zona (esta misma la pinta, dentro de #zona-preparacion).

   · NO usa Gemini: todo sale de /api/mi_zona, /api/que_hacer y /api/config, así que nunca se queda sin cuota.
   · El plan familiar se arma aquí, con plantillas: cuatro preguntas con botones. No se piden nombres ni
     teléfonos; en el plan quedan espacios en blanco que la familia completa al enviarlo por WhatsApp.
   · El avance y las respuestas se guardan solo en este navegador (localStorage "vigia_preparacion":
     {hechos: {1: true…}, plan: {quienes, reunion, mochila, contacto}, paso, zona}). Se puede parar y retomar.
   · Las recomendaciones oficiales (gob.pe) se muestran tal cual, en español, en cualquier idioma.
   · El punto de reunión y los avisos son de cada zona: si se cambia de zona, esos dos pasos se vuelven a hacer.

   Se carga DESPUÉS de index.html, inicio.js, reportar.js, zona.js y copiloto.js, y usa lo suyo: t, ds, esc, irA,
   botonOir, colorNivel, distancia, mayuscula, avisar, enlaceDe, pedirTelegram, telegram, ICONO_TELEGRAM,
   ICONO_CAMARA, window.ZONA (buscador, frases, sectores) y window.REPORTAR (practicar).
   Publica window.PREPARA = { abrir(paso), avance() }. */
VIGIA.traducciones("en", {
  "Prepárate en 5 pasos": "Get ready in 5 steps",
  "Elige tu zona": "Choose your area",
  "Entiende tu nivel": "Understand your level",
  "Arma tu plan familiar": "Make your family plan",
  "Activa los avisos": "Turn on notices",
  "Aprende a reportar": "Learn to report",
  "Zona": "Area",
  "Nivel": "Level",
  "Plan": "Plan",
  "Avisos": "Notices",
  "Reporte": "Report",
  "Paso {n}: {nombre}": "Step {n}: {nombre}",
  "listo": "done",
  "Paso {n} de {total}": "Step {n} of {total}",
  "{n} de {total} pasos listos": "{n} of {total} steps done",
  "Siguiente": "Next",
  "Anterior": "Back",
  "Ahora no": "Not now",
  "Tu zona es:": "Your area is:",
  "Se guarda solo en este navegador.": "It is saved only in this browser.",
  "Sí, es mi zona": "Yes, this is my area",
  "Cambiar de zona": "Change area",
  "Busca tu barrio o usa tu ubicación. Así VIGÍA sabe qué nivel mostrarte.":
    "Search for your neighbourhood or use your location. That is how VIGÍA knows which level to show you.",
  "Primero elige tu zona. Con eso se arma este paso.": "First choose your area. This step is built from it.",
  "Ir al paso 1": "Go to step 1",
  "No se pudo consultar tu zona.": "Your area could not be checked.",
  "Hoy, {sector} está en nivel:": "Today, {sector} is at level:",
  "Qué significa cada nivel": "What each level means",
  "Sin aviso que cuente ni lluvia fuerte prevista. Queda el riesgo del terreno.":
    "No warning that counts and no heavy rain forecast. The risk of the terrain remains.",
  "Hay aviso o lluvia fuerte. Es el nivel de las zonas con terreno poco propenso.":
    "There is a warning or heavy rain. It is the level for areas with terrain that is not very prone.",
  "Hay aviso o lluvia fuerte. Es el nivel de las zonas con terreno medianamente propenso.":
    "There is a warning or heavy rain. It is the level for areas with moderately prone terrain.",
  "Hay aviso o lluvia fuerte. Es el nivel de las zonas con terreno muy propenso.":
    "There is a warning or heavy rain. It is the level for areas with very prone terrain.",
  "Si llega un aviso o lluvia fuerte, tu zona sube a «{nivel}».": "If a warning or heavy rain comes, your area goes up to “{nivel}”.",
  "VIGÍA no da alarmas: no sabe si un huaico ya está bajando. Eso lo avisan las autoridades.":
    "VIGÍA does not sound alarms: it cannot tell whether a debris flow is already coming down. The authorities announce that.",
  "Entendido": "Got it",
  "Pregunta {n} de {total}": "Question {n} of {total}",
  "¿Quiénes viven contigo?": "Who lives with you?",
  "Marca todo lo que corresponda. No se piden nombres.": "Tick everything that applies. No names are asked for.",
  "Niñas o niños": "Children",
  "Personas mayores": "Older people",
  "Alguien que necesita ayuda para moverse": "Someone who needs help to move around",
  "Mascotas": "Pets",
  "Solo personas adultas": "Adults only",
  "Quién acompaña a las niñas y los niños:": "Who goes with the children:",
  "Quién acompaña a las personas mayores:": "Who goes with the older people:",
  "Quién ayuda a quien necesita apoyo para moverse:": "Who helps the person who needs support to move:",
  "Quién lleva a las mascotas:": "Who takes the pets:",
  "¿Dónde se reúnen si se separan?": "Where do you meet if you get separated?",
  "Espacios abiertos cerca de tu zona, según OpenStreetMap:": "Open spaces near your area, according to OpenStreetMap:",
  "a {distancia} hacia el {rumbo} del centro del sector": "{distancia} to the {rumbo} of the centre of the sector",
  "Otro lugar que ya acordamos": "Another place we have already agreed on",
  "Todavía no lo decidimos": "We have not decided yet",
  "Qué dice la recomendación oficial (gob.pe):": "What the official recommendation says (gob.pe):",
  "¿Tienes lista tu mochila para emergencias?": "Is your emergency backpack ready?",
  "Sí, ya está lista": "Yes, it is ready",
  "Todavía no": "Not yet",
  "Qué dice el INDECI sobre la mochila:": "What INDECI says about the backpack:",
  "Ver la lista oficial de artículos (INDECI)": "See the official list of items (INDECI)",
  "¿Ya acordaron a quién llamar si se separan?": "Have you agreed who to call if you get separated?",
  "Sí, ya lo acordamos": "Yes, we have agreed",
  "VIGÍA no pide ni guarda nombres ni teléfonos: los escribes tú en el plan.":
    "VIGÍA does not ask for or store names or phone numbers: you write them in the plan yourself.",
  "Tu plan familiar": "Your family plan",
  "Plan familiar de emergencia": "Family emergency plan",
  "En casa": "At home",
  "Punto de reunión": "Meeting point",
  "El lugar que ya acordamos:": "The place we have already agreed on:",
  "Falta decidirlo.": "Still to be decided.",
  "Mochila para emergencias": "Emergency backpack",
  "Lista.": "Ready.",
  "Falta armarla.": "Still to be packed.",
  "Lista oficial de artículos (INDECI):": "Official list of items (INDECI):",
  "A quién llamamos si nos separamos": "Who we call if we get separated",
  "(falta acordarlo)": "(still to be agreed)",
  "Emergencias": "Emergencies",
  "Si hay alerta (texto oficial de gob.pe)": "If there is an alert (official text from gob.pe)",
  "No es un punto de evacuación oficial: confírmalo con la municipalidad o Defensa Civil.":
    "It is not an official evacuation point: confirm it with the municipality or Civil Defence.",
  "Los espacios en blanco los completas tú al enviarlo. VIGÍA no pide ni guarda nombres ni teléfonos.":
    "You fill in the blanks yourself when you send it. VIGÍA does not ask for or store names or phone numbers.",
  "Guardar mi plan y seguir": "Save my plan and continue",
  "Enviar mi plan por WhatsApp": "Send my plan by WhatsApp",
  "Cambiar mis respuestas": "Change my answers",
  "Hecho con VIGÍA. No reemplaza las alertas oficiales.": "Made with VIGÍA. It does not replace official alerts.",
  "Un mensaje de Telegram te avisa si sube el nivel de {sector} o si un vecino reporta aguas arriba.":
    "A Telegram message tells you if the level of {sector} goes up or if a neighbour reports upstream.",
  "Toca «Abrir Telegram».": "Tap “Open Telegram”.",
  "En Telegram, toca «Iniciar».": "In Telegram, tap “Start”.",
  "Vuelve aquí y confirma.": "Come back here and confirm.",
  "Abrir Telegram": "Open Telegram",
  "Ya activé los avisos": "I have turned on the notices",
  "Desde una computadora, escanea el código con tu celular.": "On a computer, scan the code with your phone.",
  "Los avisos por Telegram no están disponibles en este momento.": "Telegram notices are not available right now.",
  "Si ves un huaico o una inundación, tu foto avisa a los vecinos suscritos aguas abajo.":
    "If you see a debris flow or a flood, your photo warns the subscribed neighbours downstream.",
  "Haz una práctica con una imagen de ejemplo. No se envía nada.": "Do a practice run with an example image. Nothing is sent.",
  "Toma la foto": "Take the photo",
  "Marca el lugar": "Mark the place",
  "Envía el reporte": "Send the report",
  "Hacer la práctica": "Do the practice run",
  "Repetir la práctica": "Repeat the practice run",
  "Ya sé cómo reportar": "I know how to report",
  "Si estás en peligro, no te quedes a tomar fotos: aléjate del cauce y llama al 115.":
    "If you are in danger, do not stay to take photos: move away from the channel and call 115.",
  "Tu preparación está completa": "Your preparation is complete",
  "Tu plan queda guardado solo en este navegador. Compártelo con tu familia.":
    "Your plan is saved only in this browser. Share it with your family.",
  "Volver a Mi zona": "Back to My area",
  "Ver mi plan": "See my plan",
  "Llevas {n} de {total} pasos": "You have done {n} of {total} steps",
  "Te falta:": "Still to do:",
  "Tu preparación: {n} de {total}": "Your preparation: {n} of {total}",
  "Sigue con: {paso}": "Next: {paso}",
  "Cinco pasos cortos para que tu familia sepa qué hacer.": "Five short steps so your family knows what to do.",
  "Empezar": "Start",
  "Continuar": "Continue",
  "Ya tienes tu zona, tu plan, los avisos y la práctica de reporte.": "You have your area, your plan, the notices and the report practice.",
  "Cambiaste de zona: revisa tu punto de reunión y los avisos.": "You changed area: check your meeting point and your notices.",
  "Bienvenida": "Welcome",
  "Qué tan en riesgo está tu zona y qué hacer": "How much at risk your area is, and what to do",
  "Te dice el nivel de alerta de tu zona de Lurigancho-Chosica para las próximas 48 horas.":
    "It tells you the alert level of your area of Lurigancho-Chosica for the next 48 hours.",
  "Te explica por qué y qué hacer, con recomendaciones oficiales.": "It explains why and what to do, with official recommendations.",
  "Te avisa por Telegram si un vecino reporta un huaico aguas arriba.": "It notifies you on Telegram if a neighbour reports a debris flow upstream.",
  "Ver primero la simulación del ciclón Yaku (2023)": "See the simulation of Cyclone Yaku (2023) first",
  "Saltar": "Skip",
});

(() => {
  const CLAVE = "vigia_preparacion", VISTA = "preparate";
  const caja = document.getElementById("preparate");
  const svg = trazos => `<svg viewBox="0 0 24 24" aria-hidden="true">${trazos}</svg>`;
  const ICONO = {
    listo: svg(`<path d="m5 12.5 4.5 4.5L19 7.5"/>`),
    atras: svg(`<path d="M15 5l-7 7 7 7"/>`),
    pin: svg(`<path d="M12 21s6.5-5.7 6.5-11a6.5 6.5 0 0 0-13 0c0 5.3 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.4"/>`),
    whatsapp: svg(`<path d="M4.5 19.5 5.8 15.6A7.6 7.6 0 1 1 8.6 18.3z"/><path d="M9.3 8.9c-.3 2.3 3.2 5.9 5.7 5.7"/>`),
    nivel: svg(`<path d="M12 4.5 21 19.5H3z"/><path d="M12 10v4.6M12 17.1v.4"/>`),
    lista: svg(`<path d="M9 6.5h10M9 12h10M9 17.5h10"/><path d="m4 6 1 1 1.8-2M4 11.5l1 1 1.8-2M4 17l1 1 1.8-2"/>`),
    campana: svg(`<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2h-14z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>`),
  };
  const HUESOS = `<div class="hueso"></div><div class="hueso"></div>`;
  const PASOS = [
    { n: 1, nombre: t("Elige tu zona"), corto: t("Zona") },
    { n: 2, nombre: t("Entiende tu nivel"), corto: t("Nivel") },
    { n: 3, nombre: t("Arma tu plan familiar"), corto: t("Plan") },
    { n: 4, nombre: t("Activa los avisos"), corto: t("Avisos") },
    { n: 5, nombre: t("Aprende a reportar"), corto: t("Reporte") },
  ];
  // Qué significa cada uno de los cuatro niveles, en el orden en que llegan del servidor (niveles_posibles)
  const SIGNIFICA = [
    t("Sin aviso que cuente ni lluvia fuerte prevista. Queda el riesgo del terreno."),
    t("Hay aviso o lluvia fuerte. Es el nivel de las zonas con terreno poco propenso."),
    t("Hay aviso o lluvia fuerte. Es el nivel de las zonas con terreno medianamente propenso."),
    t("Hay aviso o lluvia fuerte. Es el nivel de las zonas con terreno muy propenso."),
  ];
  // Primera pregunta del plan. "adultos" no se combina con las demás. acompana: la línea en blanco que deja en el plan
  const QUIENES = [
    { id: "ninos", texto: t("Niñas o niños"), acompana: t("Quién acompaña a las niñas y los niños:") },
    { id: "mayores", texto: t("Personas mayores"), acompana: t("Quién acompaña a las personas mayores:") },
    { id: "ayuda", texto: t("Alguien que necesita ayuda para moverse"), acompana: t("Quién ayuda a quien necesita apoyo para moverse:") },
    { id: "mascotas", texto: t("Mascotas"), acompana: t("Quién lleva a las mascotas:") },
    { id: "adultos", texto: t("Solo personas adultas") },
  ];
  const BLANCO = "______";

  // ----- Lo guardado en este navegador -----
  const zona = () => VIGIA.leer("vigia_mi_sector");
  function leer() {
    const g = VIGIA.leer(CLAVE) || {};
    return { hechos: g.hechos || {}, plan: g.plan || {}, paso: g.paso >= 1 && g.paso <= PASOS.length ? g.paso : 1, zona: g.zona || "" };
  }
  let e = leer();
  let pantalla = "paso";      // "paso" o "fin" (el cierre: completa, o lo que falta)
  let pregunta = 0;           // dentro del paso 3: 0 a 3 son las cuatro preguntas; 4 es el plan armado
  let cambiando = false;      // paso 1: se pidió cambiar la zona que ya estaba elegida
  let turno = 0;              // para descartar lo que llega tarde (se cambió de paso mientras cargaba)
  let abriendo = false;       // abrir() ya eligió el paso: al llegar el aviso de cambio de vista solo se pinta
  const listos = () => PASOS.filter(p => e.hechos[p.n]).length;
  const pendiente = () => PASOS.find(p => !e.hechos[p.n]);
  function guardar() {
    VIGIA.guardar(CLAVE, e);
    pintarTarjeta();
  }
  // El punto de reunión y los avisos son de cada zona: si la zona ya no es la misma, esos pasos se rehacen
  function revisarZona() {
    const id = zona()?.id || "";
    if (id === e.zona) return false;
    const habia = !!e.zona;
    e.zona = id;
    if (!id) e.hechos[1] = false;
    if (habia) {
      if (e.plan.reunion?.tipo === "espacio") { delete e.plan.reunion; e.hechos[3] = false; }
      e.hechos[4] = false;
    }
    guardar();
    return habia && !!id;
  }

  // ----- Datos (ninguno usa Gemini) -----
  const guardados = {};
  const pedir = ruta => guardados[ruta] ||= fetch(ruta).then(r => r.ok ? r.json() : null).catch(() => null)
    .then(d => { if (!d) delete guardados[ruta]; return d; });
  // Lo de Mi zona, siempre de hoy (la preparación no es de un día simulado)
  const datosDeZona = id => pedir(`/api/mi_zona?sector_id=${encodeURIComponent(id)}`).then(d => d?.encontrado ? d : null);
  // Los textos oficiales que entran en el plan: el paso de "puntos de reunión", lo que se hace ante una alerta y la mochila
  async function oficial(peligro) {
    const p = encodeURIComponent(peligro || "huaico");
    const [antes, alerta] = await Promise.all([pedir(`/api/que_hacer?nivel=preparate&peligro=${p}`), pedir(`/api/que_hacer?nivel=alerta&peligro=${p}`)]);
    if (!antes?.hay_dato || !alerta?.hay_dato) return null;
    return {
      reunion: antes.recomendaciones[0].pasos.find(x => /puntos? de reuni[oó]n/i.test(x)) || "",
      alerta: alerta.recomendaciones[0].pasos, url: alerta.url, fuente: alerta.fuente,
      mochila: antes.mochila, mochilaUrl: antes.mochila_detalle?.lista_completa_en || antes.mochila_detalle?.url || "",
    };
  }

  // ----- La pantalla: cabecera con el avance y, debajo, el paso -----
  function pintar() {
    VIGIA.callar();
    turno++;
    const n = listos();
    caja.innerHTML = `
      <header class="prep-cabeza">
        <button type="button" class="prep-volver">${ICONO.atras}<span>${t("Mi zona")}</span></button>
        <h2 class="titulo">${t("Prepárate en 5 pasos")}</h2>
        <ol class="prep-pasos">${PASOS.map(p => `<li class="${e.hechos[p.n] ? "listo" : ""}"><button type="button" data-paso="${p.n}"
            ${pantalla === "paso" && p.n === e.paso ? ' aria-current="step"' : ""}
            aria-label="${esc(t("Paso {n}: {nombre}", { n: p.n, nombre: p.nombre }))}${e.hechos[p.n] ? " · " + t("listo") : ""}">
            <i>${e.hechos[p.n] ? ICONO.listo : p.n}</i><span>${p.corto}</span></button></li>`).join("")}</ol>
        <p class="prep-cuenta" role="status">${t("{n} de {total} pasos listos", { n: `<b class="dato">${n}</b>`, total: PASOS.length })}</p>
      </header>
      <section class="tarjeta prep-paso" id="prep-paso" tabindex="-1"></section>`;
    caja.querySelector(".prep-volver").onclick = () => irA("zona");
    caja.querySelectorAll("[data-paso]").forEach(b => b.onclick = () => irAlPaso(+b.dataset.paso));
    const cuerpo = caja.querySelector("#prep-paso");
    if (pantalla === "fin") pintarFin(cuerpo);
    else [pasoZona, pasoNivel, pasoPlan, pasoAvisos, pasoReportar][e.paso - 1](cuerpo);
    document.getElementById("vista-preparate").scrollTop = 0;
  }
  // El teclado y el lector de pantalla siguen en el paso recién pintado, sin cruzar otra vez toda la barra
  const alPaso = () => caja.querySelector("#prep-paso")?.focus({ preventScroll: true });

  function irAlPaso(n, { desdeCero = true } = {}) {
    e.paso = n;
    pantalla = "paso";
    cambiando = false;
    if (desdeCero) pregunta = n === 3 && e.hechos[3] ? 4 : 0;      // con el plan ya hecho, se muestra el plan
    VIGIA.guardar(CLAVE, e);
    pintar();
    alPaso();
  }
  // Al terminar un paso se sigue con el primero que falte; si no falta ninguno, el cierre
  function hecho(n) {
    e.hechos[n] = true;
    guardar();
    seguir(n);
  }
  function seguir(n) {
    const falta = PASOS.find(p => p.n > n && !e.hechos[p.n]) || pendiente();
    if (falta && falta.n !== n) return irAlPaso(falta.n);
    alCierre();
  }
  function alCierre() {
    pantalla = "fin";
    pintar();
    alPaso();
  }

  // El marco de cada paso: "Paso 2 de 5", el botón Escuchar, el título y lo suyo
  function marco(cuerpo, n, html) {
    cuerpo.innerHTML = `<div class="prep-rotulo"><span class="rotulo">${t("Paso {n} de {total}", { n, total: PASOS.length })}</span><span class="prep-oir"></span></div>
      <h3 class="prep-titulo">${PASOS[n - 1].nombre}</h3>${html}`;
    // El audio de los pasos se guarda para no pedirlo dos veces; el del plan familiar no (dice quiénes viven en casa)
    if (VIGIA.hayVoz) cuerpo.querySelector(".prep-oir").appendChild(botonOir(() => textoDe(cuerpo), { guardar: n !== 3 }));
    cuerpo.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => b.dataset.ir === "fin" ? alCierre() : irAlPaso(+b.dataset.ir));
  }
  // Lo que se lee en voz alta: lo escrito en el paso, sin los botones de abajo. Los textos oficiales están en
  // español: con la página en otro idioma no se leen (la voz sería la del otro idioma).
  function textoDe(cuerpo) {
    const copia = cuerpo.cloneNode(true);
    copia.querySelectorAll(`.prep-oir, .prep-botones, .prep-rotulo, img, .hueso${VIGIA.idioma === "es" ? "" : ', [lang="es"]'}`).forEach(x => x.remove());
    copia.querySelectorAll(".blanco").forEach(x => x.replaceWith("…"));
    copia.querySelectorAll("h3, h4, p, li, button, small").forEach(x => x.append(/[.:;!?…»]\s*$/.test(x.textContent) ? " " : ". "));
    return copia.textContent.replace(/\s+/g, " ").replace(/(\. )+/g, ". ").trim();
  }
  const botonesDePaso = (n, principal) => `<div class="prep-botones">${principal}
    <button type="button" class="enlace" data-ir="${n < PASOS.length ? n + 1 : "fin"}">${t("Ahora no")}</button></div>`;
  const faltaZona = (cuerpo, n) => marco(cuerpo, n, `<p class="prep-texto">${t("Primero elige tu zona. Con eso se arma este paso.")}</p>
    <div class="prep-botones"><button type="button" class="boton" data-ir="1">${t("Ir al paso 1")}</button></div>`);
  function sinConexion(cuerpo, n) {
    marco(cuerpo, n, `<p class="prep-texto">${t("No se pudo consultar tu zona.")} ${t("Revisa la conexión y vuelve a intentarlo.")}</p>
      <div class="prep-botones"><button type="button" class="boton" id="prep-reintentar">${t("Volver a intentar")}</button></div>`);
    cuerpo.querySelector("#prep-reintentar").onclick = () => irAlPaso(n, { desdeCero: false });
  }

  // ----- Paso 1: elegir la zona -----
  function pasoZona(cuerpo) {
    const mia = zona();
    if (mia && !cambiando) {
      marco(cuerpo, 1, `<p class="prep-texto">${t("Tu zona es:")}</p>
        <p class="prep-zona">${ICONO.pin}<b>${esc(mia.nombre)}</b></p>
        <p class="nota">${t("Se guarda solo en este navegador.")}</p>
        <div class="prep-botones"><button type="button" class="boton" id="prep-si">${t("Sí, es mi zona")}</button>
          <button type="button" class="boton secundario" id="prep-cambiar">${t("Cambiar de zona")}</button></div>`);
      cuerpo.querySelector("#prep-si").onclick = () => hecho(1);
      cuerpo.querySelector("#prep-cambiar").onclick = () => { cambiando = true; pintar(); };
      return;
    }
    marco(cuerpo, 1, `<p class="prep-texto">${t("Busca tu barrio o usa tu ubicación. Así VIGÍA sabe qué nivel mostrarte.")}</p><div id="prep-buscar"></div>`);
    cuerpo.querySelector("#prep-buscar").replaceWith(ZONA.buscador((id, nota) => {
      const sector = ZONA.sectores().find(s => s.id === id);
      cambiando = false;
      if (!sector) { ZONA.elegir(id, nota); return; }        // sin la lista de sectores, Mi zona la guarda al confirmar con el servidor
      VIGIA.guardar("vigia_mi_sector", { id: sector.id, nombre: sector.nombre });
      document.dispatchEvent(new Event("vigia:zona"));       // Mi zona, la ficha y los ajustes se ponen al día
      avisar(t("Listo: {sector} es tu zona.", { sector: sector.nombre }));
      hecho(1);
    }));
  }

  // ----- Paso 2: el nivel de hoy y qué significa cada uno -----
  async function pasoNivel(cuerpo) {
    const mia = zona(), mio = turno;
    if (!mia) return faltaZona(cuerpo, 2);
    marco(cuerpo, 2, HUESOS);
    const d = await datosDeZona(mia.id);
    if (mio !== turno) return;
    if (!d) return sinConexion(cuerpo, 2);
    const f = ZONA.frases(d), nivel = d.nivel_alerta, sube = d.cadena.nivel_por_riesgo?.[d.cadena.nivel_de_riesgo];
    marco(cuerpo, 2, `<p class="prep-texto">${t("Hoy, {sector} está en nivel:", { sector: esc(d.sector.nombre) })}</p>
      <div class="semaforo-nivel" style="--c:${colorNivel(nivel)}"><span class="chip-nivel">${nivel === "normal" ? ZONA.ICONO.bien : ZONA.ICONO.ojo}${esc(ds(nivel))}</span>
        <small>${t("nivel {n} de {total}", { n: d.numero_de_nivel, total: d.niveles_posibles.length })}</small></div>
      <p class="prep-titular">${f.titular}</p>
      ${nivel === "normal" && sube && !d.datos_que_faltan.length ? `<p class="prep-texto">${t("Si llega un aviso o lluvia fuerte, tu zona sube a «{nivel}».", { nivel: esc(ds(sube)) })}</p>` : ""}
      <h4 class="prep-sub">${t("Qué significa cada nivel")}</h4>
      <ol class="prep-niveles">${d.niveles_posibles.map((x, i) => `<li style="--c:${colorNivel(x)}"${x === nivel ? ' class="hoy"' : ""}>
        <b>${esc(ds(x))}</b>${x === nivel ? `<small>${t("Hoy")}</small>` : ""}<span>${SIGNIFICA[i] || ""}</span></li>`).join("")}</ol>
      <p class="nota">${t("VIGÍA no da alarmas: no sabe si un huaico ya está bajando. Eso lo avisan las autoridades.")}</p>
      ${botonesDePaso(2, `<button type="button" class="boton" id="prep-entendido">${t("Entendido")}</button>`)}`);
    cuerpo.querySelector("#prep-entendido").onclick = () => hecho(2);
  }

  // ----- Paso 3: el plan familiar, con cuatro preguntas de botones (sin IA) -----
  async function pasoPlan(cuerpo) {
    const mia = zona(), mio = turno;
    if (!mia) return faltaZona(cuerpo, 3);
    marco(cuerpo, 3, HUESOS);
    const d = await datosDeZona(mia.id), of = d && await oficial(d.cadena.peligro);
    if (mio !== turno) return;
    if (!d || !of) return sinConexion(cuerpo, 3);
    const p = e.plan;
    if (pregunta === 4) {
      const falta = [p.quienes?.length, p.reunion, p.mochila, p.contacto].findIndex(x => !x);
      if (falta >= 0) pregunta = falta;
    }
    const mini = `<p class="prep-mini">${t("Pregunta {n} de {total}", { n: pregunta + 1, total: 4 })}</p>`;
    const atras = `<button type="button" class="enlace" id="prep-atras">${t("Anterior")}</button>`;
    const sigue = () => { pregunta++; VIGIA.guardar(CLAVE, e); pintar(); alPaso(); };
    const alAtras = () => { const b = cuerpo.querySelector("#prep-atras"); if (b) b.onclick = () => { pregunta--; pintar(); }; };
    // Una opción de las preguntas de una sola respuesta: al tocarla se guarda y se pasa a la siguiente
    const unica = (valor, texto, detalle = "") => `<button type="button" class="prep-opcion una" data-valor="${esc(valor)}">
      <span>${texto}${detalle ? `<small>${detalle}</small>` : ""}</span></button>`;

    if (pregunta === 0) {
      const elegidos = new Set(p.quienes || []);
      marco(cuerpo, 3, `${mini}<p class="prep-pregunta">${t("¿Quiénes viven contigo?")}</p>
        <p class="nota">${t("Marca todo lo que corresponda. No se piden nombres.")}</p>
        <div class="prep-opciones" role="group">${QUIENES.map(q => `<button type="button" class="prep-opcion" data-id="${q.id}" aria-pressed="${elegidos.has(q.id)}"><span>${q.texto}</span></button>`).join("")}</div>
        <div class="prep-botones"><button type="button" class="boton" id="prep-sigue"${elegidos.size ? "" : " disabled"}>${t("Siguiente")}</button></div>`);
      cuerpo.querySelectorAll(".prep-opcion").forEach(b => b.onclick = () => {
        const id = b.dataset.id;
        if (elegidos.has(id)) elegidos.delete(id);
        else { if (id === "adultos") elegidos.clear(); else elegidos.delete("adultos"); elegidos.add(id); }
        cuerpo.querySelectorAll(".prep-opcion").forEach(x => x.setAttribute("aria-pressed", elegidos.has(x.dataset.id)));
        cuerpo.querySelector("#prep-sigue").disabled = !elegidos.size;
      });
      cuerpo.querySelector("#prep-sigue").onclick = () => { p.quienes = QUIENES.map(q => q.id).filter(id => elegidos.has(id)); sigue(); };
    } else if (pregunta === 1) {
      const ea = d.espacio_abierto, lugares = ea?.hay_dato && ea.lugar ? [ea.lugar, ...(ea.otros || [])].slice(0, 3) : [];
      const donde = x => t("a {distancia} hacia el {rumbo} del centro del sector", { distancia: distancia(x.distancia_m), rumbo: t(x.rumbo) });
      marco(cuerpo, 3, `${mini}<p class="prep-pregunta">${t("¿Dónde se reúnen si se separan?")}</p>
        ${lugares.length ? `<p class="nota">${t("Espacios abiertos cerca de tu zona, según OpenStreetMap:")}</p>` : ""}
        <div class="prep-opciones">${lugares.map((x, i) => unica("e" + i, esc(mayuscula(ds(x.nombre))), esc(donde(x)))).join("")}
          ${unica("otro", t("Otro lugar que ya acordamos"))}${unica("pendiente", t("Todavía no lo decidimos"))}</div>
        ${lugares.length ? `<p class="aviso-caja">${esc(ds(ea.cumple_el_criterio ? ea.advertencia : ea.mensaje) || "")}</p>` : ""}
        ${of.reunion ? `<p class="nota">${t("Qué dice la recomendación oficial (gob.pe):")}</p><p class="prep-cita" lang="es">«${esc(of.reunion)}»</p>` : ""}
        <div class="prep-botones">${atras}</div>`);
      cuerpo.querySelectorAll(".prep-opcion").forEach(b => b.onclick = () => {
        const v = b.dataset.valor, x = lugares[+v.slice(1)];
        p.reunion = v === "otro" || v === "pendiente" ? { tipo: v }
          : { tipo: "espacio", nombre: x.nombre, distancia_m: x.distancia_m, rumbo: x.rumbo };
        sigue();
      });
      const marcada = p.reunion && (p.reunion.tipo === "espacio" ? "e" + lugares.findIndex(x => x.nombre === p.reunion.nombre) : p.reunion.tipo);
      cuerpo.querySelector(`.prep-opcion[data-valor="${marcada}"]`)?.setAttribute("aria-pressed", "true");
    } else if (pregunta === 2 || pregunta === 3) {
      const mochila = pregunta === 2, campo = mochila ? "mochila" : "contacto";
      marco(cuerpo, 3, `${mini}<p class="prep-pregunta">${mochila ? t("¿Tienes lista tu mochila para emergencias?") : t("¿Ya acordaron a quién llamar si se separan?")}</p>
        <div class="prep-opciones">${unica("si", mochila ? t("Sí, ya está lista") : t("Sí, ya lo acordamos"))}${unica("no", t("Todavía no"))}</div>
        ${mochila ? `<p class="nota">${t("Qué dice el INDECI sobre la mochila:")}</p><p class="prep-cita" lang="es">«${esc(of.mochila)}»</p>
            ${of.mochilaUrl ? `<p class="nota"><a href="${esc(of.mochilaUrl)}" target="_blank" rel="noopener">${t("Ver la lista oficial de artículos (INDECI)")}</a></p>` : ""}`
          : `<p class="nota">${t("VIGÍA no pide ni guarda nombres ni teléfonos: los escribes tú en el plan.")}</p>`}
        <div class="prep-botones">${atras}</div>`);
      cuerpo.querySelectorAll(".prep-opcion").forEach(b => b.onclick = () => { p[campo] = b.dataset.valor; sigue(); });
      cuerpo.querySelector(`.prep-opcion[data-valor="${p[campo]}"]`)?.setAttribute("aria-pressed", "true");
    } else {
      const partes = plan(d, of);
      marco(cuerpo, 3, `<p class="prep-mini">${t("Tu plan familiar")} · ${esc(d.sector.nombre)}</p>
        <div class="prep-plan">${partes.map(x => `<section><h4>${esc(x.titulo)}</h4>
          ${x.lineas.map(l => `<p${x.es ? ' lang="es"' : ""}>${conEnlaces(l).replaceAll(BLANCO, '<span class="blanco"></span>')}</p>`).join("")}
          ${x.nota ? `<p class="nota">${conEnlaces(x.nota)}</p>` : ""}</section>`).join("")}</div>
        <p class="nota">${t("Los espacios en blanco los completas tú al enviarlo. VIGÍA no pide ni guarda nombres ni teléfonos.")}</p>
        <div class="prep-botones"><button type="button" class="boton" id="prep-guardar">${e.hechos[3] ? t("Siguiente") : t("Guardar mi plan y seguir")}</button>
          <button type="button" class="boton secundario" id="prep-enviar">${ICONO.whatsapp}${t("Enviar mi plan por WhatsApp")}</button>
          <button type="button" class="enlace" id="prep-rehacer">${t("Cambiar mis respuestas")}</button></div>`);
      cuerpo.querySelector("#prep-guardar").onclick = () => hecho(3);
      cuerpo.querySelector("#prep-enviar").onclick = () => enviar(d, partes);
      cuerpo.querySelector("#prep-rehacer").onclick = () => { pregunta = 0; pintar(); };
    }
    alAtras();
  }

  // El plan, por partes: [{titulo, lineas, nota, es}]. Sirve igual para la pantalla y para el mensaje de WhatsApp.
  // es: el texto es el oficial, en español. Los espacios en blanco (______) los completa la familia.
  function plan(d, of) {
    const p = e.plan, quienes = (p.quienes || []).map(id => QUIENES.find(q => q.id === id)).filter(Boolean);
    const r = p.reunion || { tipo: "pendiente" };
    return [
      { titulo: t("En casa"), lineas: [mayuscula(quienes.map(q => q.texto.toLowerCase()).join(", ")) + ".",
                                       ...quienes.filter(q => q.acompana).map(q => `${q.acompana} ${BLANCO}`)] },
      { titulo: t("Punto de reunión"),
        lineas: r.tipo === "espacio" ? [`${mayuscula(ds(r.nombre))} (${t("a {distancia} hacia el {rumbo} del centro del sector", { distancia: distancia(r.distancia_m), rumbo: t(r.rumbo) })}).`]
              : r.tipo === "otro" ? [`${t("El lugar que ya acordamos:")} ${BLANCO}`] : [t("Falta decidirlo.")],
        nota: r.tipo === "espacio" ? t("No es un punto de evacuación oficial: confírmalo con la municipalidad o Defensa Civil.") : "" },
      { titulo: t("Mochila para emergencias"), lineas: [p.mochila === "si" ? t("Lista.") : t("Falta armarla."),
                                                        ...(of.mochilaUrl ? [`${t("Lista oficial de artículos (INDECI):")} ${of.mochilaUrl}`] : [])] },
      { titulo: t("A quién llamamos si nos separamos"), lineas: [BLANCO + (p.contacto === "si" ? "" : " " + t("(falta acordarlo)"))] },
      { titulo: t("Emergencias"), lineas: [d.telefonos.map(x => `${x.numero} (${ds(x.nombre)})`).join(" · ")] },
      { titulo: t("Si hay alerta (texto oficial de gob.pe)"), lineas: of.alerta.map(x => "• " + x), es: true, nota: `${t("Fuente:")} ${of.url}` },
    ];
  }
  // "https://www.gob.pe/37566-…" se muestra como el enlace "gob.pe"
  const conEnlaces = texto => esc(texto).replace(/https?:\/\/(?:www\.)?([^\/\s]+)\S*/g, (url, sitio) => `<a href="${url}" target="_blank" rel="noopener">${sitio}</a>`);
  // Sale del celular de la persona, por WhatsApp: no pasa por VIGÍA ni se guarda en ningún servidor
  function enviar(d, partes) {
    const mensaje = [`*${t("Plan familiar de emergencia")} · ${d.sector.nombre}*`,
      ...partes.map(x => [`*${x.titulo}*`, ...x.lineas, x.nota].filter(Boolean).join("\n")),
      `${t("Hecho con VIGÍA. No reemplaza las alertas oficiales.")}\n${enlaceDe(d.sector.nombre)}`].join("\n\n");
    window.open("https://wa.me/?text=" + encodeURIComponent(mensaje), "_blank", "noopener");
  }

  // ----- Paso 4: los avisos por Telegram -----
  async function pasoAvisos(cuerpo) {
    const mia = zona(), mio = turno;
    if (!mia) return faltaZona(cuerpo, 4);
    marco(cuerpo, 4, HUESOS);
    await pedirTelegram;
    if (mio !== turno) return;
    if (!telegram.telegram_enlace) {
      marco(cuerpo, 4, `<p class="prep-texto">${t("Los avisos por Telegram no están disponibles en este momento.")}</p>${botonesDePaso(4, "")}`);
      return;
    }
    const directo = `${telegram.telegram_enlace}?start=s_${encodeURIComponent(mia.id)}`;
    marco(cuerpo, 4, `<p class="prep-texto">${t("Un mensaje de Telegram te avisa si sube el nivel de {sector} o si un vecino reporta aguas arriba.", { sector: esc(mia.nombre) })}</p>
      <div class="prep-telegram">
        <ol class="prep-lista"><li>${t("Toca «Abrir Telegram».")}</li><li>${t("En Telegram, toca «Iniciar».")}</li><li>${t("Vuelve aquí y confirma.")}</li></ol>
        <figure class="prep-qr"><img src="/api/telegram/qr.svg?sector=${encodeURIComponent(mia.id)}" width="116" height="116" loading="lazy" alt="${t("Código QR que abre el bot de VIGÍA en Telegram")}">
          <figcaption class="nota">${t("Desde una computadora, escanea el código con tu celular.")}</figcaption></figure>
      </div>
      <p class="nota">${t("Es gratis. De ti solo se guarda el número del chat: ni tu nombre ni tu teléfono.")}</p>
      ${botonesDePaso(4, `<a class="boton" id="prep-telegram" href="${esc(directo)}" target="_blank" rel="noopener">${ICONO_TELEGRAM}${t("Abrir Telegram")}</a>
        <button type="button" class="boton secundario" id="prep-activado">${t("Ya activé los avisos")}</button>`)}`);
    // Después de abrir Telegram, lo que sigue es confirmar: ese botón pasa a ser el principal
    cuerpo.querySelector("#prep-telegram").addEventListener("click", () => {
      cuerpo.querySelector("#prep-telegram").classList.add("secundario");
      cuerpo.querySelector("#prep-activado").classList.remove("secundario");
    });
    cuerpo.querySelector("#prep-activado").onclick = () => hecho(4);
  }

  // ----- Paso 5: una práctica de reporte, con una imagen de ejemplo. No se envía nada (web/reportar.js) -----
  function pasoReportar(cuerpo) {
    const hayPractica = typeof window.REPORTAR?.practicar === "function";
    marco(cuerpo, 5, `<p class="prep-texto">${t("Si ves un huaico o una inundación, tu foto avisa a los vecinos suscritos aguas abajo.")}</p>
      ${hayPractica ? `<p class="prep-texto">${t("Haz una práctica con una imagen de ejemplo. No se envía nada.")}</p>` : ""}
      <ol class="prep-lista"><li>${t("Toma la foto")}</li><li>${t("Marca el lugar")}</li><li>${t("Envía el reporte")}</li></ol>
      <p class="aviso-caja">${t("Si estás en peligro, no te quedes a tomar fotos: aléjate del cauce y llama al 115.")}</p>
      ${botonesDePaso(5, hayPractica ? `<button type="button" class="boton" id="prep-practica">${ICONO_CAMARA}${e.hechos[5] ? t("Repetir la práctica") : t("Hacer la práctica")}</button>`
                                     : `<button type="button" class="boton" id="prep-practica">${t("Ya sé cómo reportar")}</button>`)}`);
    cuerpo.querySelector("#prep-practica").onclick = () => {
      if (!hayPractica) return hecho(5);
      // La práctica es una ventana encima de esta vista: al llegar a su última pantalla, el paso queda hecho
      REPORTAR.practicar({ alTerminar: () => hecho(5) });
    };
  }

  // ----- El cierre: "Tu preparación está completa" o lo que falta -----
  async function pintarFin(cuerpo) {
    const n = listos(), mia = zona(), mio = turno;
    if (n < PASOS.length) {
      cuerpo.innerHTML = `<h3 class="prep-titulo">${t("Llevas {n} de {total} pasos", { n, total: PASOS.length })}</h3>
        <p class="prep-texto">${t("Te falta:")}</p>
        <div class="prep-opciones">${PASOS.filter(p => !e.hechos[p.n]).map(p => `<button type="button" class="prep-opcion falta" data-ir="${p.n}"><i>${p.n}</i><span>${p.nombre}</span></button>`).join("")}</div>
        <div class="prep-botones"><button type="button" class="boton secundario" id="prep-a-zona">${t("Volver a Mi zona")}</button></div>`;
      cuerpo.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => irAlPaso(+b.dataset.ir));
    } else {
      cuerpo.innerHTML = `<div class="prep-fin"><span class="prep-sello">${ICONO.listo}</span>
        <h3 class="prep-titulo">${t("Tu preparación está completa")}</h3>
        <p class="prep-texto">${t("Tu plan queda guardado solo en este navegador. Compártelo con tu familia.")}</p></div>
        <div class="prep-botones"><button type="button" class="boton" id="prep-enviar" disabled>${ICONO.whatsapp}${t("Enviar mi plan por WhatsApp")}</button>
          <button type="button" class="boton secundario" id="prep-a-zona">${t("Volver a Mi zona")}</button>
          <button type="button" class="enlace" id="prep-ver-plan">${t("Ver mi plan")}</button></div>`;
      cuerpo.querySelector("#prep-ver-plan").onclick = () => irAlPaso(3);
      // El plan se pide antes: al tocar el botón, WhatsApp tiene que abrirse de inmediato (si no, el navegador lo bloquea)
      const d = mia && await datosDeZona(mia.id), of = d && await oficial(d.cadena.peligro);
      if (mio !== turno) return;
      const boton = cuerpo.querySelector("#prep-enviar");
      if (d && of) { boton.disabled = false; boton.onclick = () => enviar(d, plan(d, of)); }
    }
    cuerpo.querySelector("#prep-a-zona").onclick = () => irA("zona");
  }

  // ----- La tarjeta "Tu preparación" de Mi zona (web/zona.js deja el hueco #zona-preparacion) -----
  function pintarTarjeta() {
    const tarjeta = document.getElementById("zona-preparacion");
    if (!tarjeta) return;
    const n = listos(), sigue = pendiente(), total = PASOS.length;
    tarjeta.hidden = false;
    tarjeta.innerHTML = `<span class="rotulo">${t("Prepárate en 5 pasos")}</span>
      <div class="prep-resumen"><b class="dato">${n}<small>/${total}</small></b>
        <div><h3>${n === total ? t("Tu preparación está completa") : t("Tu preparación: {n} de {total}", { n, total })}</h3>
          <p>${n === total ? t("Ya tienes tu zona, tu plan, los avisos y la práctica de reporte.")
              : n ? t("Sigue con: {paso}", { paso: sigue.nombre }) : t("Cinco pasos cortos para que tu familia sepa qué hacer.")}</p></div></div>
      <div class="prep-barra" aria-hidden="true">${PASOS.map(p => `<i${e.hechos[p.n] ? ' class="on"' : ""}></i>`).join("")}</div>
      <button type="button" class="boton${n === total ? " secundario" : ""}">${n === total ? t("Ver mi plan") : n ? t("Continuar") : t("Empezar")}</button>`;
    tarjeta.querySelector("button").onclick = () => abrir(n === total ? 3 : undefined);
  }

  // Abre la vista en un paso (o en el primero que falte; con todo hecho, en el cierre)
  function abrir(paso) {
    const falta = pendiente();
    pantalla = paso || falta ? "paso" : "fin";
    e.paso = paso || falta?.n || e.paso;
    pregunta = e.paso === 3 && e.hechos[3] ? 4 : 0;
    cambiando = false;
    VIGIA.guardar(CLAVE, e);
    if (document.body.dataset.vista === VISTA) { pintar(); alPaso(); } else { abriendo = true; irA(VISTA); }
  }

  // ----- La bienvenida: solo la primera vez, y solo a quien llega sin zona y sin un enlace a un sector -----
  function bienvenida() {
    if (VIGIA.leer("vigia_bienvenida") || zona() || location.hash || new URLSearchParams(location.search).has("sector")) return;
    const d = document.createElement("dialog");
    d.className = "dialogo bienvenida";
    d.setAttribute("aria-labelledby", "bienvenida-titulo");
    d.innerHTML = `<div class="dialogo-cuerpo">
        <button type="button" class="enlace bienvenida-saltar">${t("Saltar")}</button>
        <div class="bienvenida-marca"><svg class="isotipo" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 12 16 26l10-14"/><circle cx="16" cy="6.5" r="2.9"/></svg>
          <span class="rotulo">${t("Bienvenida")}</span><b>VIG<span>Í</span>A</b></div>
        <h2 id="bienvenida-titulo">${t("Qué tan en riesgo está tu zona y qué hacer")}</h2>
        <ul><li>${ICONO.nivel}<span>${t("Te dice el nivel de alerta de tu zona de Lurigancho-Chosica para las próximas 48 horas.")}</span></li>
          <li>${ICONO.lista}<span>${t("Te explica por qué y qué hacer, con recomendaciones oficiales.")}</span></li>
          <li>${ICONO.campana}<span>${t("Te avisa por Telegram si un vecino reporta un huaico aguas arriba.")}</span></li></ul>
        <div class="segmentos" role="group" aria-label="${t("Idioma")}">
          ${Object.entries(VIGIA.IDIOMAS).map(([id, nombre]) => `<button type="button" data-idioma="${id}" lang="${id}" aria-pressed="${id === VIGIA.idioma}">${esc(nombre)}</button>`).join("")}</div>
        <button type="button" class="boton bienvenida-empezar">${t("Empezar")}</button>
        <button type="button" class="enlace bienvenida-yaku" hidden>${t("Ver primero la simulación del ciclón Yaku (2023)")}</button>
        <p class="nota">${t("VIGÍA no reemplaza las alertas oficiales del SENAMHI, INDECI ni de la municipalidad.")}</p>
      </div>`;
    const cerrar = () => { VIGIA.guardar("vigia_bienvenida", 1); d.close(); d.remove(); };
    d.addEventListener("cancel", () => VIGIA.guardar("vigia_bienvenida", 1));          // Esc también cuenta como vista
    d.querySelector(".bienvenida-saltar").onclick = cerrar;
    d.querySelector(".bienvenida-empezar").onclick = () => { cerrar(); abrir(1); };
    // Cambiar de idioma recarga la página: la bienvenida vuelve a salir, ya en el otro idioma
    d.querySelectorAll("[data-idioma]").forEach(b => b.onclick = () => VIGIA.cambiarIdioma(b.dataset.idioma));
    const yaku = d.querySelector(".bienvenida-yaku");
    yaku.hidden = typeof window.YAKU?.abrir !== "function";                            // web/yaku.js se carga después
    yaku.onclick = () => { cerrar(); window.YAKU.abrir(); };
    document.body.appendChild(d);
    d.showModal();
    d.querySelector(".bienvenida-empezar").focus();
    document.addEventListener("DOMContentLoaded", () => { yaku.hidden = typeof window.YAKU?.abrir !== "function"; }, { once: true });
  }

  // ----- Arranque y cambios que vienen de fuera -----
  revisarZona();
  document.addEventListener("vigia:zona", () => {
    const cambio = revisarZona();
    if (document.body.dataset.vista !== VISTA) return;
    if (cambio) avisar(t("Cambiaste de zona: revisa tu punto de reunión y los avisos."));
    pintar();
  });
  document.addEventListener("vigia:zona-pintada", pintarTarjeta);
  document.addEventListener("vigia:vista", ev => {
    if (ev.detail.vista !== VISTA) return;
    if (!abriendo) {                              // se llegó con el botón Atrás o por el enlace #preparate
      e = leer();                                 // otra pestaña pudo avanzar
      revisarZona();
      const falta = pendiente();
      if (!falta) pantalla = "fin";
      else if (pantalla === "fin" || (e.hechos[e.paso] && e.paso !== 3)) { pantalla = "paso"; e.paso = falta.n; }
      pregunta = e.paso === 3 && e.hechos[3] ? 4 : 0;
    }
    abriendo = false;
    pintar();
    alPaso();
  });
  window.PREPARA = { abrir, avance: () => ({ listos: listos(), total: PASOS.length }) };
  pintarTarjeta();
  if (document.body.dataset.vista === VISTA) abrir(e.hechos[e.paso] ? 0 : e.paso);     // al recargar: el paso donde se estaba
  bienvenida();
})();
