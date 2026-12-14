/* VIGÍA — Mi cuenta (Amazon Cognito) y "Mis lugares".

   Para qué sirve una cuenta: guardar tus lugares (casa, trabajo, colegio…) y ver el nivel de hoy de cada uno
   en cualquier celular; y con la misma sesión confirmar reportes en Comunidad y reportar sin identificarte
   cada vez. Sin cuenta, VIGÍA funciona igual. Si el servidor no tiene las variables de Cognito
   (GET /api/cuenta/config → activa: false) este archivo no muestra nada.

   Contrato (lo usan comunidad.js y reportar.js; no cambiarlo):
     window.CUENTA = {
       activa()            ¿esta instalación tiene cuentas?
       lista               promesa: se cumple cuando ya se sabe si hay cuentas y si hay sesión
       sesion()            { correo } o null
       token()             promesa del ID token vigente (se renueva solo) o null
       entrar({ volver })  manda a la pantalla de Cognito; al volver deja a la persona en `volver` ("#comunidad"…)
       salir()             cierra la sesión (aquí y en Cognito)
       abrir()             ventana "Mi cuenta"
       lugares()           los lugares guardados: [{ clave, sector_id, sector, nivel }]
       volviendo           true si esta carga de la página viene de la pantalla de Cognito
     }
     Evento en document: "vigia:cuenta" cada vez que cambia la sesión.

   Cómo se entra: código de autorización + PKCE contra la pantalla de inicio de sesión de Cognito (cliente
   público, sin secreto). Al volver con ?code=&state= se comprueba el `state`, se cambia el código por los
   tokens, se comprueba el `nonce` y se limpia la dirección. La sesión queda en localStorage "vigia_cuenta";
   los tokens duran poco, el de renovación rota en cada uso y al cerrar sesión se revoca.

   Usa de la página: VIGIA (comun.js), irA, avisar, esc, ds, mayuscula, colorNivel, fechaSim y window.ZONA.
   En Mi zona llena dos huecos que deja zona.js en cada pintada (evento "vigia:zona-pintada"):
   #zona-lugares (mis lugares, para cambiar de zona de un toque) y #zona-cuenta (la tarjeta de la cuenta). */
VIGIA.traducciones("en", {
  "Mi cuenta": "My account",
  "opcional": "optional",
  "Mis lugares": "My places",
  "Casa": "Home",
  "Trabajo": "Work",
  "Colegio": "School",
  "Familia": "Family",
  "Otro lugar": "Other place",
  "Con una cuenta guardas tus lugares (casa, trabajo, colegio) y ves el nivel de hoy de cada uno en cualquier celular.": "With an account you save your places (home, work, school) and see today's level for each one on any phone.",
  "Con la misma cuenta confirmas reportes de vecinos y reportas sin identificarte cada vez.": "With the same account you confirm neighbours' reports and send your own without identifying yourself every time.",
  "Crear cuenta o entrar": "Create account or sign in",
  "VIGÍA funciona igual sin cuenta. Solo se guarda tu correo y los sectores que elijas.": "VIGÍA works the same without an account. Only your email and the sectors you choose are stored.",
  "Guardar {zona} como:": "Save {zona} as:",
  "Guardado: {lugar} · {zona}": "Saved: {lugar} · {zona}",
  "Quitado: {lugar}": "Removed: {lugar}",
  "{lugar}: guardado aquí. Toca para quitarlo": "{lugar}: saved here. Tap to remove it",
  "{lugar}: ahora es {zona}. Toca para cambiarlo a esta zona": "{lugar}: currently {zona}. Tap to change it to this area",
  "{lugar} · {zona}: {nivel}. Ver esta zona": "{lugar} · {zona}: {nivel}. View this area",
  "Ver mi cuenta y mis lugares": "View my account and my places",
  "Entraste con": "Signed in as",
  "Todavía no guardaste ningún lugar. Elige una zona en Mi zona y guárdala como Casa, Trabajo o Colegio.": "You have not saved any place yet. Choose an area in My area and save it as Home, Work or School.",
  "Quitar": "Remove",
  "Quitar {lugar}": "Remove {lugar}",
  "Hoy": "Today",
  "Qué se guarda": "What is stored",
  "Tu correo, en Amazon Cognito (el servicio de cuentas de AWS). Sirve solo para entrar.": "Your email, in Amazon Cognito (the AWS accounts service). It is only used to sign in.",
  "Los sectores que guardas como tus lugares, junto a un número que no dice quién eres.": "The sectors you save as your places, next to a number that does not say who you are.",
  "Nada más: ni tu nombre, ni tu teléfono, ni tu ubicación.": "Nothing else: not your name, your phone number or your location.",
  "Cerrar sesión": "Sign out",
  "Borrar mi cuenta y mis datos": "Delete my account and my data",
  "¿Borrar tu cuenta?": "Delete your account?",
  "Se borran tus lugares guardados y tu correo de Amazon Cognito. No se puede deshacer.": "Your saved places and your email in Amazon Cognito will be deleted. This cannot be undone.",
  "Sí, borrar todo": "Yes, delete everything",
  "No, volver": "No, go back",
  "Borrando…": "Deleting…",
  "Tu cuenta y tus lugares se borraron.": "Your account and your places were deleted.",
  "Se borraron tus lugares, pero no se pudo borrar tu correo de Amazon Cognito. Intenta de nuevo en un minuto.": "Your places were deleted, but your email could not be deleted from Amazon Cognito. Try again in a minute.",
  "No se pudo borrar ahora. Intenta de nuevo en un minuto.": "It could not be deleted right now. Try again in a minute.",
  "No se pudo guardar ahora. Intenta de nuevo en un minuto.": "It could not be saved right now. Try again in a minute.",
  "Tu sesión venció. Entra otra vez a tu cuenta.": "Your session expired. Sign in to your account again.",
  "No se pudo iniciar la sesión. Intenta de nuevo.": "Sign-in could not be completed. Try again.",
  "Ya entraste a tu cuenta.": "You are signed in.",
  "Cerrar": "Close",
});

(() => {
  const t = VIGIA.t;
  const CLAVE = "vigia_cuenta";            // localStorage: la sesión
  const IDA = "vigia_cuenta_ida";          // sessionStorage: lo que se necesita al volver de Cognito
  const ALCANCES = "openid email aws.cognito.signin.user.admin";
  const NOMBRES = { casa: "Casa", trabajo: "Trabajo", colegio: "Colegio", familia: "Familia", otro: "Otro lugar" };
  const ICONOS = {
    casa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/></svg>',
    trabajo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="8" width="17" height="11.5" rx="2"/><path d="M9 8V5.5h6V8M3.5 13h17"/></svg>',
    colegio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 9.5 9.5-5 9.5 5-9.5 5z"/><path d="M6.5 12v4.5c1.5 1.4 3.4 2 5.5 2s4-.6 5.5-2V12M21.5 9.500v5"/></svg>',
    familia: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="8" r="3"/><circle cx="17" cy="9.5" r="2.3"/><path d="M2.5 19.500c.4-3.4 2.8-5.5 6-5.500s5.6 2.1 6 5.500M15.5 14.200c3-.5 5.4 1.4 6 5.3"/></svg>',
    otro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    persona: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c.7-4 3.6-6 7.5-6s6.8 2 7.5 6"/></svg>',
    visto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.500L19 7.5"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };

  let config = { activa: false, dominio: "", cliente: "", region: "" };
  let sesion = leerSesion();
  let lugares = [];           // [{ clave, sector_id, sector, nivel }]
  let renovando = null;       // la renovación en curso (una sola a la vez)
  let turno = 0;              // para no pintar una respuesta vieja de /api/mis_lugares

  // ----- Guardado -----
  function leerSesion() {
    try {
      const s = JSON.parse(localStorage.getItem(CLAVE));
      return s && s.id_token && s.vence ? s : null;
    } catch { return null; }
  }
  function guardarSesion(nueva) {
    sesion = nueva;
    try { nueva ? localStorage.setItem(CLAVE, JSON.stringify(nueva)) : localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento: la sesión dura lo que la página */ }
  }
  function anunciar() { document.dispatchEvent(new Event("vigia:cuenta")); }
  function cerrarAqui() {
    guardarSesion(null);
    lugares = [];
    anunciar();
  }

  // ----- Piezas del inicio de sesión (PKCE) -----
  const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const alAzar = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
  const sha256 = async texto => b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto))));
  const deVuelta = () => location.origin + "/";      // la dirección registrada en Cognito: siempre la raíz
  const cognito = ruta => `https://${config.dominio}${ruta}`;

  function contenidoDe(token) {
    try {
      const b64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0))));
    } catch { return {}; }
  }

  function conFormulario(ruta, campos) {
    return fetch(cognito(ruta), { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
                                  body: new URLSearchParams(campos) });
  }

  function sesionDe(tokens, anterior) {
    const datos = contenidoDe(tokens.id_token);
    return { id_token: tokens.id_token, access_token: tokens.access_token,
             refresh_token: tokens.refresh_token || anterior?.refresh_token || "",     // con rotación llega uno nuevo cada vez
             vence: (datos.exp || 0) * 1000, correo: datos.email || anterior?.correo || "" };
  }

  async function entrar({ volver = "" } = {}) {
    if (!config.activa) return;
    const verificador = alAzar(48), estado = alAzar(16), nonce = alAzar(16);
    try { sessionStorage.setItem(IDA, JSON.stringify({ verificador, estado, nonce, volver: volver || location.hash, hora: Date.now() })); }
    catch { avisar(t("No se pudo iniciar la sesión. Intenta de nuevo.")); return; }
    const pedido = new URLSearchParams({
      response_type: "code", client_id: config.cliente, redirect_uri: deVuelta(), scope: ALCANCES,
      code_challenge: await sha256(verificador), code_challenge_method: "S256", state: estado, nonce,
      lang: VIGIA.idioma === "en" ? "en" : "es" });
    location.assign(cognito("/oauth2/authorize?" + pedido));
  }

  // Al volver de Cognito: ?code=&state= (o ?error=&state=). Devuelve la vista a la que hay que llevar a la persona.
  async function alVolver() {
    const pedido = new URLSearchParams(location.search);
    if (!pedido.has("state") || !(pedido.has("code") || pedido.has("error"))) return null;
    let ida = null;
    try { ida = JSON.parse(sessionStorage.getItem(IDA)); sessionStorage.removeItem(IDA); } catch { /* sin almacenamiento */ }
    const limpiar = () => history.replaceState(null, "", location.pathname + (ida?.volver || ""));
    const bien = ida && ida.estado === pedido.get("state") && Date.now() - ida.hora < 20 * 60000;
    if (!config.activa || !bien || !pedido.has("code")) {      // no es nuestro pedido (o la persona canceló): no se usa el código
      limpiar();
      if (config.activa && ida) avisar(t("No se pudo iniciar la sesión. Intenta de nuevo."));
      return ida?.volver || "";
    }
    try {
      const r = await conFormulario("/oauth2/token", { grant_type: "authorization_code", client_id: config.cliente,
        code: pedido.get("code"), redirect_uri: deVuelta(), code_verifier: ida.verificador });
      const tokens = r.ok ? await r.json() : null;
      if (!tokens?.id_token || contenidoDe(tokens.id_token).nonce !== ida.nonce) throw new Error("sin sesión");
      guardarSesion(sesionDe(tokens));
      avisar(t("Ya entraste a tu cuenta."));
    } catch {
      avisar(t("No se pudo iniciar la sesión. Intenta de nuevo."));
    }
    limpiar();
    return ida.volver || "";
  }

  // El ID token vigente. Si le queda menos de un minuto se renueva con el token de renovación.
  async function token() {
    if (!sesion) return null;
    if (Date.now() < sesion.vence - 60000) return sesion.id_token;
    return (renovando ||= renovar().finally(() => { renovando = null; }));
  }

  async function renovar() {
    const usada = sesion;
    if (!usada.refresh_token) { cerrarAqui(); return null; }
    let r;
    try { r = await conFormulario("/oauth2/token", { grant_type: "refresh_token", client_id: config.cliente, refresh_token: usada.refresh_token }); }
    catch { return Date.now() < usada.vence ? usada.id_token : null; }       // sin red: la sesión se conserva
    if (r.ok) {
      const tokens = await r.json().catch(() => null);
      if (tokens?.id_token) { guardarSesion(sesionDe(tokens, usada)); return sesion.id_token; }
    }
    // Otra pestaña pudo renovar antes (el token de renovación rota): si dejó una sesión más nueva, se usa esa
    const otra = leerSesion();
    if (otra && otra.refresh_token !== usada.refresh_token && Date.now() < otra.vence - 60000) { sesion = otra; return otra.id_token; }
    if (r.status >= 500) return null;                                         // falla de Cognito: no se pierde la sesión
    cerrarAqui();
    avisar(t("Tu sesión venció. Entra otra vez a tu cuenta."));
    return null;
  }

  async function salir() {
    const anterior = sesion;
    cerrarAqui();
    if (!config.activa) return;
    if (anterior?.refresh_token) {
      try { await conFormulario("/oauth2/revoke", { token: anterior.refresh_token, client_id: config.cliente }); } catch { /* se cierra igual */ }
    }
    location.assign(cognito("/logout?" + new URLSearchParams({ client_id: config.cliente, logout_uri: deVuelta() })));
  }

  // ----- Mis lugares (la API de VIGÍA) -----
  async function pedir(metodo, ruta, cuerpo) {
    const llave = await token();
    if (!llave) return null;
    const dia = typeof fechaSim === "undefined" ? "" : fechaSim;
    const r = await fetch(ruta + (dia ? "?fecha=" + dia : ""), { method: metodo,
      headers: { Authorization: "Bearer " + llave, ...(cuerpo ? { "Content-Type": "application/json" } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined }).catch(() => null);
    if (r?.status === 401) { cerrarAqui(); avisar(t("Tu sesión venció. Entra otra vez a tu cuenta.")); return null; }
    return r?.ok ? r.json().catch(() => null) : null;
  }

  async function cargarLugares() {
    const mio = ++turno;
    const d = sesion ? await pedir("GET", "/api/mis_lugares") : null;
    if (mio !== turno) return;
    if (d) lugares = d.lugares;
    else if (!sesion) lugares = [];
    pintarEnMiZona();
    pintarVentana();
  }

  async function cambiar(metodo, clave, cuerpo, hecho) {
    turno++;                                                    // una carga que venía en camino ya no vale
    const d = await pedir(metodo, "/api/mis_lugares/" + clave, cuerpo);
    if (d) { lugares = d.lugares; avisar(hecho); }
    else if (sesion) avisar(t("No se pudo guardar ahora. Intenta de nuevo en un minuto."));
    pintarEnMiZona();
    pintarVentana();
  }

  // ----- En Mi zona -----
  const nombre = clave => t(NOMBRES[clave] || NOMBRES.otro);
  const nivelEscrito = nivel => mayuscula(ds(nivel));
  const zonaActual = () => window.ZONA?.guardada?.() || null;

  function irALugar(id) {
    if (zonaActual()?.id !== id) window.ZONA.elegir(id);
    irA("zona");
  }

  // Las dos piezas de Mi zona se pintan enteras cada vez. Para que el teclado y el lector de pantalla no
  // pierdan su lugar, el botón que tenía el foco lo vuelve a tener (volverA: el que se acaba de apretar,
  // que queda apagado mientras se guarda y por eso suelta el foco).
  let volverA = "";
  function marcaDe(f) {
    if (!f?.matches) return "";
    if (f.matches("#zona-cuenta .cuenta-clave")) return `#zona-cuenta .cuenta-clave[data-clave="${f.dataset.clave}"]`;
    if (f.matches("#zona-cuenta .cuenta-abrir")) return "#zona-cuenta .cuenta-abrir";
    if (f.matches("#zona-cuenta .cuenta-entrar")) return "#zona-cuenta .cuenta-entrar";
    if (f.matches("#zona-lugares .lugar")) return `#zona-lugares .lugar[data-id="${f.dataset.id}"]`;
    return "";
  }
  function pintarEnMiZona() {
    const fila = document.getElementById("zona-lugares"), tarjeta = document.getElementById("zona-cuenta");
    if (!fila || !tarjeta) return;
    const f = document.activeElement;
    const marca = fila.contains(f) || tarjeta.contains(f) ? marcaDe(f) : f === document.body ? volverA : "";
    if (f === document.body || marca) volverA = "";
    pintarLasDos(fila, tarjeta);
    if (marca) document.querySelector(marca)?.focus({ preventScroll: true });
  }
  function pintarLasDos(fila, tarjeta) {
    const zona = zonaActual();
    if (!config.activa) { fila.hidden = tarjeta.hidden = true; return; }

    // Mis lugares: un toque cambia de zona. El nivel va escrito, no solo en color
    fila.hidden = !(sesion && lugares.length);
    fila.innerHTML = fila.hidden ? "" : `<span class="rotulo">${t("Mis lugares")}</span>
      <div class="lugares-fila">${lugares.map(l => `<button type="button" class="lugar" data-id="${esc(l.sector_id)}" style="--c:${colorNivel(l.nivel)}"
          ${zona?.id === l.sector_id ? 'aria-current="true"' : ""}
          aria-label="${esc(t("{lugar} · {zona}: {nivel}. Ver esta zona", { lugar: nombre(l.clave), zona: l.sector, nivel: nivelEscrito(l.nivel) }))}">
          ${ICONOS[l.clave] || ICONOS.otro}<span class="lugar-texto"><b>${esc(nombre(l.clave))}</b> · ${esc(l.sector)}</span>
          <span class="lugar-nivel">${esc(nivelEscrito(l.nivel))}</span></button>`).join("")}</div>`;
    fila.querySelectorAll(".lugar").forEach(b => { b.onclick = () => irALugar(b.dataset.id); });

    // La tarjeta de la cuenta
    tarjeta.hidden = false;
    if (!sesion) {
      tarjeta.innerHTML = `<span class="rotulo"><span>${t("Mi cuenta")}</span><span>${t("opcional")}</span></span>${paraQueSirve()}`;
      tarjeta.querySelector(".cuenta-entrar").onclick = () => entrar();
      return;
    }
    const botones = Object.keys(NOMBRES).map(clave => {
      const guardado = lugares.find(l => l.clave === clave), aqui = guardado && guardado.sector_id === zona?.id;
      const titulo = aqui ? t("{lugar}: guardado aquí. Toca para quitarlo", { lugar: nombre(clave) })
        : guardado ? t("{lugar}: ahora es {zona}. Toca para cambiarlo a esta zona", { lugar: nombre(clave), zona: guardado.sector }) : "";
      return `<button type="button" class="cuenta-clave" data-clave="${clave}" aria-pressed="${aqui ? "true" : "false"}"${titulo ? ` title="${esc(titulo)}"` : ""}>
        ${aqui ? ICONOS.visto : ICONOS[clave]}<span>${esc(nombre(clave))}</span></button>`;
    }).join("");
    tarjeta.innerHTML = `<span class="rotulo"><span>${t("Mi cuenta")}</span><span class="cuenta-correo-corto">${esc(sesion.correo)}</span></span>
      ${zona ? `<p class="cuenta-guardar">${t("Guardar {zona} como:", { zona: `<b>${esc(zona.nombre)}</b>` })}</p>
      <div class="cuenta-claves">${botones}</div>` : ""}
      <div class="fila-botones"><button type="button" class="enlace cuenta-abrir">${ICONOS.persona}${t("Ver mi cuenta y mis lugares")}</button></div>`;
    tarjeta.querySelector(".cuenta-abrir").onclick = abrir;
    tarjeta.querySelectorAll(".cuenta-clave").forEach(b => {
      b.onclick = () => {
        const clave = b.dataset.clave;
        volverA = document.activeElement === b ? marcaDe(b) : "";      // solo si de verdad tenía el foco (con el dedo, en iPhone, no lo tiene)
        tarjeta.querySelectorAll(".cuenta-clave").forEach(x => { x.disabled = true; });
        if (b.getAttribute("aria-pressed") === "true") cambiar("DELETE", clave, null, t("Quitado: {lugar}", { lugar: nombre(clave) }));
        else cambiar("PUT", clave, { sector_id: zona.id }, t("Guardado: {lugar} · {zona}", { lugar: nombre(clave), zona: zona.nombre }));
      };
    });
  }

  function paraQueSirve() {
    return `<p class="cuenta-para">${t("Con una cuenta guardas tus lugares (casa, trabajo, colegio) y ves el nivel de hoy de cada uno en cualquier celular.")}
        ${t("Con la misma cuenta confirmas reportes de vecinos y reportas sin identificarte cada vez.")}</p>
      <div class="fila-botones"><button type="button" class="boton secundario cuenta-entrar">${ICONOS.persona}${t("Crear cuenta o entrar")}</button></div>
      <p class="nota">${t("VIGÍA funciona igual sin cuenta. Solo se guarda tu correo y los sectores que elijas.")}</p>`;
  }

  // ----- La ventana "Mi cuenta" -----
  let confirmando = false;     // se está preguntando si de verdad se borra la cuenta
  let abridor = null;          // quién abrió la ventana: ahí vuelve el foco al cerrarla
  let trasQuitar = -1;         // fila del lugar que se acaba de quitar: el foco sigue en esa parte de la lista

  function ventana() {
    let d = document.getElementById("cuenta-ventana");
    if (!d) {
      d = document.createElement("dialog");
      d.id = "cuenta-ventana";
      d.className = "dialogo cuenta-ventana";
      d.setAttribute("aria-labelledby", "cuenta-ventana-titulo");
      d.innerHTML = `<header class="dialogo-cabeza"><h2 id="cuenta-ventana-titulo"></h2>
          <button type="button" class="dialogo-cerrar" aria-label="${esc(t("Cerrar"))}">${ICONOS.cerrar}</button></header>
        <div class="dialogo-cuerpo"></div>`;
      d.querySelector(".dialogo-cerrar").onclick = () => d.close();
      d.addEventListener("click", e => { if (e.target === d) d.close(); });      // clic fuera del cuadro
      d.addEventListener("close", () => {
        confirmando = false;
        // El navegador devuelve el foco a quien abrió la ventana, pero la tarjeta de Mi zona se repintó mientras
        // estaba abierta y ese botón ya no existe: se busca el de ahora
        const a = abridor;
        abridor = null;
        const f = document.activeElement;
        if (a && (!f || f === document.body || d.contains(f))) (typeof a === "string" ? document.querySelector(a) : a)?.focus?.();
      });
      document.body.appendChild(d);
    }
    return d;
  }

  function abrir() {
    if (!config.activa) return;
    confirmando = false;
    const d = ventana();
    if (!d.open) abridor = marcaDe(document.activeElement) || document.activeElement;
    if (!d.open) d.showModal();
    pintarVentana();
    if (sesion) cargarLugares();                // el nivel de cada lugar, al día
  }

  function pintarVentana() {
    const d = document.getElementById("cuenta-ventana");
    if (!d?.open) return;
    const cuerpo = d.querySelector(".dialogo-cuerpo");
    d.querySelector("h2").textContent = confirmando ? t("¿Borrar tu cuenta?") : t("Mi cuenta");
    // El cuerpo se pinta entero: lo que tenía el foco lo vuelve a tener (focoDeVentana, al final de cada camino)
    const f = document.activeElement, dentro = cuerpo.contains(f);
    const marca = !dentro ? "" : f.matches(".cuenta-lugar") ? `.cuenta-lugar[data-id="${f.dataset.id}"]`
      : f.matches(".cuenta-quitar") ? `.cuenta-quitar[data-clave="${f.dataset.clave}"]`
      : "." + ([...f.classList].find(c => c.startsWith("cuenta-")) || "cuenta-salir");
    const focoDeVentana = () => {
      const quitar = cuerpo.querySelectorAll(".cuenta-quitar");
      if (trasQuitar >= 0 && (dentro || f === document.body))
        (quitar[Math.min(trasQuitar, quitar.length - 1)] || cuerpo.querySelector(".cuenta-salir, .cuenta-entrar"))?.focus();
      else if (dentro) (cuerpo.querySelector(marca) || d.querySelector(".dialogo-cerrar")).focus();
      trasQuitar = -1;
    };
    if (!sesion) {
      cuerpo.innerHTML = paraQueSirve();
      cuerpo.querySelector(".cuenta-entrar").onclick = () => entrar();
      focoDeVentana();
      return;
    }
    if (confirmando) {
      cuerpo.innerHTML = `<p>${t("Se borran tus lugares guardados y tu correo de Amazon Cognito. No se puede deshacer.")}</p>
        <div class="cuenta-pie"><button type="button" class="boton secundario cuenta-no">${t("No, volver")}</button>
          <button type="button" class="boton cuenta-si">${t("Sí, borrar todo")}</button></div>`;
      cuerpo.querySelector(".cuenta-no").onclick = () => { confirmando = false; pintarVentana(); cuerpo.querySelector(".cuenta-borrar")?.focus(); };
      cuerpo.querySelector(".cuenta-si").onclick = e => borrarCuenta(e.currentTarget);
      cuerpo.querySelector(".cuenta-no").focus();
      return;
    }
    const filas = lugares.map(l => `<li style="--c:${colorNivel(l.nivel)}">
        <button type="button" class="cuenta-lugar" data-id="${esc(l.sector_id)}"
          aria-label="${esc(t("{lugar} · {zona}: {nivel}. Ver esta zona", { lugar: nombre(l.clave), zona: l.sector, nivel: nivelEscrito(l.nivel) }))}">
          ${ICONOS[l.clave] || ICONOS.otro}<span class="cuenta-lugar-texto"><b>${esc(nombre(l.clave))}</b><span>${esc(l.sector)}</span></span>
          <span class="estado">${typeof fechaSim !== "undefined" && fechaSim ? "" : t("Hoy") + ": "}${esc(nivelEscrito(l.nivel))}</span></button>
        <button type="button" class="enlace cuenta-quitar" data-clave="${l.clave}" aria-label="${esc(t("Quitar {lugar}", { lugar: nombre(l.clave) }))}">${t("Quitar")}</button></li>`).join("");
    cuerpo.innerHTML = `<p class="cuenta-correo"><span class="rotulo">${t("Entraste con")}</span><b>${esc(sesion.correo)}</b></p>
      <h3 class="rotulo">${t("Mis lugares")}</h3>
      ${lugares.length ? `<ul class="cuenta-lugares">${filas}</ul>`
        : `<p class="nota">${t("Todavía no guardaste ningún lugar. Elige una zona en Mi zona y guárdala como Casa, Trabajo o Colegio.")}</p>`}
      <h3 class="rotulo">${t("Qué se guarda")}</h3>
      <ul class="cuenta-guarda">
        <li>${t("Tu correo, en Amazon Cognito (el servicio de cuentas de AWS). Sirve solo para entrar.")}</li>
        <li>${t("Los sectores que guardas como tus lugares, junto a un número que no dice quién eres.")}</li>
        <li>${t("Nada más: ni tu nombre, ni tu teléfono, ni tu ubicación.")}</li>
      </ul>
      <div class="cuenta-pie"><button type="button" class="boton secundario cuenta-salir">${t("Cerrar sesión")}</button>
        <button type="button" class="enlace cuenta-borrar">${t("Borrar mi cuenta y mis datos")}</button></div>`;
    cuerpo.querySelectorAll(".cuenta-lugar").forEach(b => { b.onclick = () => { d.close(); irALugar(b.dataset.id); }; });
    cuerpo.querySelectorAll(".cuenta-quitar").forEach(b => {
      b.onclick = () => {
        trasQuitar = document.activeElement === b ? [...cuerpo.querySelectorAll(".cuenta-quitar")].indexOf(b) : -1;
        b.disabled = true;
        cambiar("DELETE", b.dataset.clave, null, t("Quitado: {lugar}", { lugar: nombre(b.dataset.clave) }));
      };
    });
    cuerpo.querySelector(".cuenta-salir").onclick = salir;
    cuerpo.querySelector(".cuenta-borrar").onclick = () => { confirmando = true; pintarVentana(); };
    focoDeVentana();
  }

  // Borra primero lo que guarda VIGÍA y después la cuenta de Cognito, con el permiso de la propia persona
  async function borrarCuenta(boton) {
    boton.disabled = true;
    boton.textContent = t("Borrando…");
    const hecho = await pedir("DELETE", "/api/cuenta");
    if (!hecho) {
      if (sesion) avisar(t("No se pudo borrar ahora. Intenta de nuevo en un minuto."));
      confirmando = false;
      pintarVentana();
      return;
    }
    lugares = [];
    const borrada = await fetch(`https://cognito-idp.${config.region}.amazonaws.com/`, { method: "POST",
      headers: { "Content-Type": "application/x-amz-json-1.1", "X-Amz-Target": "AWSCognitoIdentityProviderService.DeleteUser" },
      body: JSON.stringify({ AccessToken: sesion.access_token }) }).then(r => r.ok).catch(() => false);
    confirmando = false;
    if (!borrada) {
      avisar(t("Se borraron tus lugares, pero no se pudo borrar tu correo de Amazon Cognito. Intenta de nuevo en un minuto."));
      pintarEnMiZona();
      pintarVentana();
      return;
    }
    document.getElementById("cuenta-ventana")?.close();
    cerrarAqui();
    avisar(t("Tu cuenta y tus lugares se borraron."));
    // Cognito todavía guarda su propia sesión de la pantalla de entrada: se cierra pasando por /logout
    setTimeout(() => location.assign(cognito("/logout?" + new URLSearchParams({ client_id: config.cliente, logout_uri: deVuelta() }))), 1600);
  }

  // ----- Arranque -----
  const volviendo = (() => { const p = new URLSearchParams(location.search); return p.has("state") && (p.has("code") || p.has("error")); })();
  const paginaLista = new Promise(listo => {
    if (document.readyState === "complete") listo();
    else addEventListener("load", listo, { once: true });
  });

  const lista = (async () => {
    try { config = await fetch("/api/cuenta/config").then(r => r.ok ? r.json() : config); } catch { /* sin cuentas */ }
    if (!config.activa) sesion = null;                          // esta instalación no tiene cuentas: no se toca lo guardado
    const volver = await alVolver();
    if (volver !== null) paginaLista.then(() => {               // de vuelta de Cognito: a donde estaba la persona
      const vista = String(volver).replace(/^#/, "");
      if (vista && typeof irA === "function") irA(vista);
    });
  })();

  lista.then(() => {
    anunciar();
    document.addEventListener("vigia:cuenta", () => { if (sesion) cargarLugares(); else { pintarEnMiZona(); pintarVentana(); } });
    document.addEventListener("vigia:zona-pintada", pintarEnMiZona);
    document.addEventListener("vigia:dia", () => { if (sesion) cargarLugares(); });
    addEventListener("storage", e => {                          // otra pestaña entró, renovó o salió
      if (e.key !== CLAVE || !config.activa) return;
      const antes = !!sesion;
      sesion = leerSesion();
      if (antes !== !!sesion) anunciar();
    });
    if (sesion) cargarLugares(); else pintarEnMiZona();
  });

  window.CUENTA = {
    activa: () => config.activa,
    lista,
    sesion: () => (sesion ? { correo: sesion.correo } : null),
    token,
    entrar,
    salir,
    abrir,
    lugares: () => lugares.map(l => ({ ...l })),
    volviendo,
  };
})();
