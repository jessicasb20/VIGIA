/* VIGÍA · Comunidad: los reportes de los vecinos de las últimas 24 horas, con "Yo también lo veo" y "Ya pasó".

   · Pide GET /api/comunidad (no usa Gemini). Primero van los reportes de la zona elegida (localStorage
     vigia_mi_sector) o que bajan hacia ella; después, los del resto del distrito.
   · Toda publicación dice "Sin verificar". De quien reporta solo se ve la zona ("Vecino de Pedregal Alto").
   · Confirmar pide una sesión, para que cada persona cuente una sola vez: la cuenta de VIGÍA (window.CUENTA)
     o, si la persona ya inició sesión con Google en esta pestaña para reportar, esa misma (REPORTAR.sesion()).
   · En la simulación solo se ven los reportes hechos en ese día simulado (la cinta amarilla la pinta index.html).
   · Se vuelve a pintar con vigia:dia, vigia:avisos, vigia:zona, vigia:vista y vigia:cuenta.
   Se carga después de index.html, inicio.js, cuenta.js, reportar.js y zona.js, y usa lo suyo: t, esc, ds,
   fechaSim, avisar, cargarAvisos. */
VIGIA.traducciones("en", {
  "Comunidad": "Community",
  "Lo que reportan los vecinos en las últimas 24 horas.": "What neighbours have reported in the last 24 hours.",
  "Nadie ha verificado estos reportes: una IA revisó la foto y nada más. No reemplazan las alertas oficiales.":
    "Nobody has verified these reports: an AI checked the photo and nothing else. They do not replace official alerts.",
  "Reportar con foto": "Report with a photo",
  "Actualizar": "Refresh",
  "Cargando los reportes de los vecinos…": "Loading neighbours' reports…",
  "No se pudo cargar Comunidad. Revisa tu internet.": "Community could not be loaded. Check your connection.",
  "Reintentar": "Try again",
  "No hay reportes de vecinos en las últimas 24 horas.": "No neighbour reports in the last 24 hours.",
  "No hay reportes de vecinos hechos en este día de la simulación.": "No neighbour reports were made on this simulated day.",
  "Que no haya reportes no quiere decir que no haya peligro: mira el nivel de tu zona.":
    "No reports does not mean no danger: check the level for your area.",
  "Si ves un huaico o una inundación, aléjate del cauce primero. Después, si puedes, avisa con una foto.":
    "If you see a debris flow or a flood, move away from the channel first. Then, if you can, report it with a photo.",
  "Ver mi zona": "See my area",
  "En tu zona o aguas arriba de ella · {zona}": "In your area or upstream of it · {zona}",
  "En el resto del distrito": "In the rest of the district",
  "No hay reportes en tu zona ({zona}) ni aguas arriba de ella en las últimas 24 horas.":
    "No reports in your area ({zona}) or upstream of it in the last 24 hours.",
  "Huaico": "Debris flow",
  "Inundación": "Flood",
  "gravedad baja": "low severity",
  "gravedad media": "medium severity",
  "gravedad alta": "high severity",
  "Sin verificar": "Unverified",
  "Vecino de {zona}": "Neighbour from {zona}",
  "Un vecino": "A neighbour",
  "hace un momento": "just now",
  "hace {n} min": "{n} min ago",
  "hace {n} h": "{n} h ago",
  "Revisión automática (IA)": "Automatic check (AI)",
  "Alerta comunitaria: se avisó a los vecinos aguas abajo.": "Community alert: neighbours downstream were notified.",
  "Vecinos indican que ya pasó.": "Neighbours say it has passed.",
  "Este reporte es tuyo: otro vecino tiene que confirmarlo.": "This report is yours: another neighbour has to confirm it.",
  "Yo también lo veo": "I see it too",
  "Ya pasó": "It has passed",
  "Ver foto": "View photo",
  "Ocultar foto": "Hide photo",
  "Foto del reporte de un vecino. Sin verificar.": "Photo from a neighbour's report. Unverified.",
  "Foto enviada por un vecino. Se guarda 7 días y luego se borra.": "Photo sent by a neighbour. It is stored for 7 days and then deleted.",
  "No se pudo abrir la foto.": "The photo could not be opened.",
  "Para que cada vecino cuente una sola vez, confirma con tu cuenta.": "So that each neighbour counts only once, confirm with your account.",
  "Entrar a mi cuenta": "Sign in to my account",
  "Para confirmar hace falta una cuenta.": "You need an account to confirm.",
  "Tu sesión venció. Entra otra vez a tu cuenta para confirmar.": "Your session expired. Sign in again to confirm.",
  "Ya lo habías confirmado.": "You had already confirmed it.",
  "Anotado. Si otro vecino también lo confirma, se avisa aguas abajo.": "Noted. If another neighbour also confirms it, people downstream are notified.",
  "Anotado. Alerta comunitaria: se avisó a {n} suscriptores aguas abajo.": "Noted. Community alert: {n} subscribers downstream were notified.",
  "Anotado. Alerta comunitaria, pero todavía no hay suscriptores aguas abajo.": "Noted. Community alert, but there are no subscribers downstream yet.",
  "Anotado. No se repitió el aviso a los vecinos.": "Noted. The notice to neighbours was not repeated.",
  "Anotado. Dos vecinos indican que ya pasó.": "Noted. Two neighbours say it has passed.",
  "Anotado.": "Noted.",
  "Ese reporte es tuyo: tiene que confirmarlo otra persona.": "That report is yours: someone else has to confirm it.",
  "Esa publicación ya no está en Comunidad.": "That post is no longer in Community.",
  "Ya confirmaste muchas veces hace poco. Espera un rato.": "You confirmed many times recently. Wait a while.",
  "No se pudo anotar. Inténtalo otra vez en un minuto.": "It could not be noted. Try again in a minute.",
  "No hay conexión con VIGÍA. Revisa tu internet.": "No connection to VIGÍA. Check your internet.",
  "Si hay peligro, aléjate del cauce hacia una zona alta y llama:": "If there is danger, move away from the channel to higher ground and call:",
  "Teléfonos de emergencia": "Emergency numbers",
  "Defensa Civil": "Civil Defence",
  "Bomberos": "Fire brigade",
  "Policía": "Police",
  "Con dos vecinos que confirmen en 30 minutos, VIGÍA avisa por Telegram a los suscriptores aguas abajo.":
    "When two neighbours confirm within 30 minutes, VIGÍA notifies subscribers downstream on Telegram.",
});

(() => {
  const cuerpo = document.getElementById("comunidad");
  if (!cuerpo) return;
  const t = VIGIA.t;
  const TELEFONOS = [["115", "Defensa Civil"], ["116", "Bomberos"], ["105", "Policía"]];
  const OJO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const VISTO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  const RELOJ = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
  const CAMARA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>`;
  const IMAGEN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="9.5" r="1.2"/></svg>`;

  const e = {
    datos: null,          // la última respuesta de /api/comunidad
    estado: "cargando",   // cargando | lista | error
    turno: 0,             // para descartar una respuesta que llega tarde
    pedir: null,          // { id, texto, entrar }: la publicación donde se explica que hace falta la cuenta
    fotos: {},            // id -> enlace temporal ya pedido (o "error")
    ocupado: null,        // id + tipo de la confirmación que se está enviando
    vieja: true,          // hay que volver a pedir la lista al entrar a la vista
  };
  const visible = () => document.body.dataset.vista === "comunidad";
  const dia = () => (typeof fechaSim === "string" ? fechaSim : "");
  const miZona = () => VIGIA.leer("vigia_mi_sector");
  const decir = texto => { if (typeof avisar === "function") avisar(texto); };

  // La sesión: la cuenta de VIGÍA o, si no, la de Google con la que la persona reportó en esta pestaña
  async function sesion() {
    let token = null;
    try { if (window.CUENTA?.activa?.()) token = await CUENTA.token(); } catch (error) { token = null; }
    return token || window.REPORTAR?.sesion?.() || null;
  }

  async function cargar({ callado = false } = {}) {
    const mio = ++e.turno, zona = miZona();
    e.vieja = false;
    if (!callado || !e.datos) { e.estado = e.datos ? e.estado : "cargando"; pintar(); }
    try { await window.CUENTA?.lista; } catch (error) { /* sin cuentas */ }
    const token = await sesion();
    let datos = null;
    try {
      const r = await fetch(`/api/comunidad?sector_id=${encodeURIComponent(zona?.id || "")}${dia() ? "&fecha=" + dia() : ""}`,
        token ? { headers: { Authorization: "Bearer " + token } } : {});
      datos = r.ok ? await r.json() : null;
    } catch (error) { datos = null; }
    if (mio !== e.turno) return;
    if (datos) { e.datos = datos; e.estado = "lista"; }
    else if (!e.datos || !callado) { e.datos = null; e.estado = "error"; }
    pintar();
    // Al entrar se empieza por arriba (el navegador baja solo hasta #comunidad y, con letra grande, se pasa)
    if (!callado) cuerpo.parentElement.scrollTop = 0;
  }

  // ----- Pintar -----
  const haceCuanto = min => min < 1 ? t("hace un momento") : min < 60 ? t("hace {n} min", { n: min })
                                                                     : t("hace {n} h", { n: Math.floor(min / 60) });
  const telefonos = () => `<nav class="telefonos" aria-label="${t("Teléfonos de emergencia")}">
    ${TELEFONOS.map(([numero, nombre]) => `<a href="tel:${numero}"><b>${numero}</b><span>${t(nombre)}</span></a>`).join("")}</nav>`;
  const TIPO = () => ({ huaico: t("Huaico"), "inundación": t("Inundación") });
  const GRAVEDAD = () => ({ baja: t("gravedad baja"), media: t("gravedad media"), alta: t("gravedad alta") });

  function publicacion(p) {
    const revision = [TIPO()[p.tipo] || esc(p.tipo), GRAVEDAD()[p.gravedad]].filter(Boolean).join(", ");
    const foto = e.fotos[p.id];
    const boton = (tipo, icono, texto, n, hecho, deshabilitado) => `
      <button type="button" class="com-boton" data-confirmar="${tipo}" aria-pressed="${hecho ? "true" : "false"}"${deshabilitado ? " disabled" : ""}>
        ${hecho ? VISTO : icono}<span>${texto}</span><b class="dato">${n}</b></button>`;
    const pedir = e.pedir?.id === p.id ? `<div class="com-pedir" role="status"><p>${esc(e.pedir.texto)}</p>
        ${e.pedir.entrar ? `<button type="button" class="boton" data-entrar>${t("Entrar a mi cuenta")}</button>` : ""}</div>` : "";
    return `<article class="com-pub" data-id="${p.id}" data-tipo="${esc(p.tipo)}">
      <header class="com-cabeza">
        <span class="com-tipo">${TIPO()[p.tipo] || esc(p.tipo)}</span>
        <span class="com-etiqueta">${t("Sin verificar")}</span>
        <time class="dato" datetime="${esc(p.creado)}">${haceCuanto(p.hace_min)}</time>
      </header>
      <p class="com-quien"><b>${p.zona ? t("Vecino de {zona}", { zona: esc(p.zona) }) : t("Un vecino")}</b>${p.quebrada ? `<span>${esc(p.quebrada)}</span>` : ""}</p>
      <p class="com-revision"><span class="rotulo">${t("Revisión automática (IA)")}</span>${revision}${p.descripcion ? `<q lang="es">${esc(p.descripcion)}</q>` : ""}</p>
      ${p.alerta_comunitaria ? `<p class="com-estado alerta">${t("Alerta comunitaria: se avisó a los vecinos aguas abajo.")}</p>` : ""}
      ${p.ya_paso_dicho ? `<p class="com-estado paso">${t("Vecinos indican que ya pasó.")}</p>` : ""}
      ${p.es_mio ? `<p class="nota">${t("Este reporte es tuyo: otro vecino tiene que confirmarlo.")}</p>` : ""}
      <div class="com-botones">
        ${boton("lo_veo", OJO, t("Yo también lo veo"), p.lo_veo, p.yo.lo_veo, p.es_mio)}
        ${boton("ya_paso", RELOJ, t("Ya pasó"), p.ya_paso, p.yo.ya_paso, false)}
        ${p.tiene_foto ? `<button type="button" class="com-boton foto" data-foto aria-expanded="${foto && foto !== "error" ? "true" : "false"}">${IMAGEN}<span>${foto && foto !== "error" ? t("Ocultar foto") : t("Ver foto")}</span></button>` : ""}
      </div>
      ${foto === "error" ? `<p class="aviso-caja" role="alert">${t("No se pudo abrir la foto.")}</p>`
        : foto ? `<figure class="com-foto"><img src="${esc(foto)}" alt="${t("Foto del reporte de un vecino. Sin verificar.")}" loading="lazy">
                   <figcaption class="nota">${t("Foto enviada por un vecino. Se guarda 7 días y luego se borra.")}</figcaption></figure>` : ""}
      ${pedir}
    </article>`;
  }

  function pintar() {
    const d = e.datos, zona = miZona();
    const cabeza = `<header class="com-titulo">
        <div><h2>${t("Comunidad")}</h2>
          <p>${t("Lo que reportan los vecinos en las últimas 24 horas.")}</p></div>
        <div class="com-acciones">
          <button type="button" class="boton" data-reportar>${CAMARA}${t("Reportar con foto")}</button>
          <button type="button" class="boton secundario" data-actualizar>${t("Actualizar")}</button>
        </div>
      </header>
      <p class="com-aviso">${t("Nadie ha verificado estos reportes: una IA revisó la foto y nada más. No reemplazan las alertas oficiales.")}</p>`;
    const pie = `<section class="com-pie">
        <p>${t("Si hay peligro, aléjate del cauce hacia una zona alta y llama:")}</p>${telefonos()}
        <p class="nota">${t("Con dos vecinos que confirmen en 30 minutos, VIGÍA avisa por Telegram a los suscriptores aguas abajo.")}</p>
      </section>`;
    let medio;
    if (e.estado === "cargando") medio = `<p class="com-espera" role="status">${t("Cargando los reportes de los vecinos…")}</p>`;
    else if (e.estado === "error" || !d) medio = `<div class="com-vacio" role="alert"><p>${t("No se pudo cargar Comunidad. Revisa tu internet.")}</p>
        <button type="button" class="boton secundario" data-actualizar>${t("Reintentar")}</button></div>`;
    else if (!d.publicaciones.length) medio = `<div class="com-vacio">
        <h3>${d.repeticion ? t("No hay reportes de vecinos hechos en este día de la simulación.") : t("No hay reportes de vecinos en las últimas 24 horas.")}</h3>
        <p>${t("Que no haya reportes no quiere decir que no haya peligro: mira el nivel de tu zona.")}</p>
        <p>${t("Si ves un huaico o una inundación, aléjate del cauce primero. Después, si puedes, avisa con una foto.")}</p>
        <div class="com-acciones"><button type="button" class="boton" data-reportar>${CAMARA}${t("Reportar con foto")}</button>
          <button type="button" class="boton secundario" data-zona>${t("Ver mi zona")}</button></div>
      </div>`;
    else {
      const mias = d.publicaciones.filter(p => p.de_mi_zona), otras = d.publicaciones.filter(p => !p.de_mi_zona);
      const nombre = esc(zona?.nombre || "");
      medio = (zona ? (mias.length ? `<h3 class="com-grupo">${t("En tu zona o aguas arriba de ella · {zona}", { zona: nombre })}</h3>
                                      <div class="com-lista">${mias.map(publicacion).join("")}</div>`
                                   : `<p class="com-sin-zona">${t("No hay reportes en tu zona ({zona}) ni aguas arriba de ella en las últimas 24 horas.", { zona: nombre })}</p>`) : "")
            + (otras.length ? `${zona ? `<h3 class="com-grupo">${t("En el resto del distrito")}</h3>` : ""}
                               <div class="com-lista">${otras.map(publicacion).join("")}</div>` : "");
    }
    const arriba = cuerpo.parentElement.scrollTop, conFoco = botonConFoco();
    cuerpo.innerHTML = cabeza + medio + pie;
    cuerpo.parentElement.scrollTop = arriba;
    if (conFoco) cuerpo.querySelector(conFoco)?.focus({ preventScroll: true });
  }
  // La lista se pinta entera cada vez. Quien usa el teclado o un lector de pantalla no pierde su lugar:
  // el botón que tenía el foco ("Yo también lo veo", "Ver foto", "Actualizar"…) lo vuelve a tener.
  function botonConFoco() {
    const f = document.activeElement;
    if (!f || f.tagName !== "BUTTON" || !cuerpo.contains(f)) return "";
    const cual = f.dataset.confirmar ? `[data-confirmar="${f.dataset.confirmar}"]`
      : ["foto", "entrar", "reportar", "actualizar", "zona"].filter(k => k in f.dataset).map(k => `[data-${k}]`)[0];
    const pub = f.closest(".com-pub")?.dataset.id;
    return cual ? (pub ? `.com-pub[data-id="${pub}"] ` : "") + "button" + cual : "";
  }

  // ----- Confirmar y ver la foto -----
  async function confirmar(id, tipo) {
    if (e.ocupado) return;
    const token = await sesion();
    if (!token) {
      const hayCuentas = !!window.CUENTA?.activa?.();
      e.pedir = { id, entrar: hayCuentas, texto: hayCuentas ? t("Para que cada vecino cuente una sola vez, confirma con tu cuenta.")
                                                           : t("Para confirmar hace falta una cuenta.") };
      return pintar();
    }
    e.ocupado = id + tipo;
    e.pedir = null;
    let r = null, d = null;
    try {
      r = await fetch(`/api/comunidad/${id}/confirmar`, { method: "POST", body: JSON.stringify({ tipo }),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token } });
      d = await r.json().catch(() => null);
    } catch (error) { r = null; }
    e.ocupado = null;
    if (r?.ok && d) {
      decir(!d.nueva ? t("Ya lo habías confirmado.")
        : tipo === "ya_paso" ? (d.ya_paso_dicho ? t("Anotado. Dos vecinos indican que ya pasó.") : t("Anotado."))
        : d.hubo_aviso ? (d.avisados > 0 ? t("Anotado. Alerta comunitaria: se avisó a {n} suscriptores aguas abajo.", { n: d.avisados })
                                         : t("Anotado. Alerta comunitaria, pero todavía no hay suscriptores aguas abajo."))
        : d.nivel === "alerta comunitaria" ? t("Anotado. No se repitió el aviso a los vecinos.")
        : t("Anotado. Si otro vecino también lo confirma, se avisa aguas abajo."));
      if (d.hubo_aviso && typeof cargarAvisos === "function") cargarAvisos();   // la pestaña Avisos y el mapa
      return cargar({ callado: true });
    }
    if (r?.status === 401) {
      e.pedir = { id, entrar: !!window.CUENTA?.activa?.(), texto: t("Tu sesión venció. Entra otra vez a tu cuenta para confirmar.") };
      return pintar();
    }
    decir(!r ? t("No hay conexión con VIGÍA. Revisa tu internet.")
      : r.status === 409 ? t("Ese reporte es tuyo: tiene que confirmarlo otra persona.")
      : r.status === 404 ? t("Esa publicación ya no está en Comunidad.")
      : r.status === 429 ? t("Ya confirmaste muchas veces hace poco. Espera un rato.")
      : t("No se pudo anotar. Inténtalo otra vez en un minuto."));
    if (r?.status === 404) cargar({ callado: true });
  }
  async function verFoto(id) {
    if (e.fotos[id] && e.fotos[id] !== "error") { delete e.fotos[id]; return pintar(); }   // ocultar
    const d = await fetch(`/api/comunidad/${id}/foto`).then(r => r.ok ? r.json() : null).catch(() => null);
    e.fotos[id] = d?.url || "error";
    pintar();
  }

  cuerpo.addEventListener("click", evento => {
    const boton = evento.target.closest("button");
    if (!boton) return;
    const id = Number(boton.closest(".com-pub")?.dataset.id);
    if (boton.dataset.confirmar) confirmar(id, boton.dataset.confirmar);
    else if ("foto" in boton.dataset) verFoto(id);
    else if ("entrar" in boton.dataset) window.CUENTA?.entrar({ volver: "#comunidad" });
    else if ("reportar" in boton.dataset) window.REPORTAR?.abrir();
    else if ("actualizar" in boton.dataset) { e.estado = "cargando"; e.datos = null; cargar(); }
    else if ("zona" in boton.dataset && typeof irA === "function") irA("zona");
  });

  // ----- Cuándo se vuelve a pedir -----
  const refrescar = () => { e.pedir = null; if (visible()) cargar({ callado: true }); else e.vieja = true; };
  document.addEventListener("vigia:dia", () => { e.datos = null; e.fotos = {}; refrescar(); });
  document.addEventListener("vigia:avisos", refrescar);
  document.addEventListener("vigia:zona", refrescar);
  document.addEventListener("vigia:cuenta", refrescar);
  document.addEventListener("vigia:vista", () => { if (visible()) cargar({ callado: !e.vieja && !!e.datos }); });
  setInterval(() => { if (visible() && !document.hidden && !e.ocupado) cargar({ callado: true }); }, 60000);
  if (visible()) cargar();
})();
