/* VIGÍA · reportar con foto desde la web (con sesión de Google): el reporte guiado y su modo práctica.

   Hace en el navegador lo que en Telegram es "manda una foto y luego tu ubicación", en TRES PASOS con una acción
   cada uno: 1) la foto, 2) el lugar y 3) enviar (ahí se inicia sesión con Google, si hace falta). Todo va a
   POST /api/reportar (app/reportes_web.py). Las reglas son las mismas que en Telegram: si la IA ve un huaico o una
   inundación junto a un cauce, se avisa a los suscriptores aguas abajo; una foto reenviada o una captura no avisa a
   nadie, y si la IA no responde tampoco. Al final, una pantalla explica qué pasó con el reporte.

   Se carga DESPUÉS del script de index.html y usa lo suyo (mapa, fechaSim, esCelular, abrirPanel, irA, margen, esc,
   cargarAvisos, verReporte, botonOir) y lo de comun.js (t, VIGIA). Los estilos están en web/reportar.css.
   · Se engancha al botón #reportar-boton y deja window.abrirReporte(punto) para abrirlo desde otro sitio
     (punto = { lat, lon } es opcional: el diálogo sale con el lugar ya marcado).
   · window.REPORTAR = { abrir(punto), practicar({ alTerminar }) }. La PRÁCTICA recorre los mismos tres pasos con
     una imagen de ejemplo (web/ejemplo-reporte.svg, un dibujo propio) y un lugar de ejemplo. No se envía nada: no
     llama al servidor ni a la IA, y no pide la sesión de Google, la cámara ni la ubicación. alTerminar() se llama
     una sola vez, al llegar a la pantalla final (la usa el paso 5 de "Prepárate en 5 pasos").
   · El botón de Google (Google Identity Services) se le pide a Google SOLO al abrir el diálogo del reporte de verdad.
   · La sesión es el "ID token" que entrega Google: vive en sessionStorage hasta que vence (una hora) o se cierra
     la pestaña. El nombre que se muestra se lee del token aquí mismo; el servidor no lo guarda.
   · La foto se reduce aquí a 1600 px antes de enviarla: pesa menos y pierde los datos de la cámara (el GPS).
   · Colores: celeste para todo lo que se toca; los cálidos solo para datos (nivel del aviso, simulación,
     advertencias y teléfonos de emergencia). */
VIGIA.traducciones("en", {
  "Reportar con foto": "Report with a photo",
  "Cerrar": "Close",
  "Cancelar": "Cancel",
  "Reintentar": "Try again",
  "Cargando…": "Loading…",
  "SIMULACIÓN · {fecha}: ejercicio": "SIMULATION · {fecha}: drill",
  "No está pasando ahora. El aviso solo llega a quienes siguen esta misma simulación.":
    "This is not happening now. The notice only reaches people following this same simulation.",
  "<b>Si estás en peligro, no te quedes a tomar fotos.</b> Aléjate del cauce hacia una zona alta y llama:":
    "<b>If you are in danger, do not stay to take photos.</b> Move away from the channel to higher ground and call:",
  "Defensa Civil": "Civil Defence",
  "Bomberos": "Fire brigade",
  "Policía": "Police",
  "Si ves un huaico o una inundación, tu foto avisa a los vecinos suscritos aguas abajo de la misma quebrada.":
    "If you see a debris flow or a flood, your photo warns the subscribed neighbours downstream along the same ravine.",
  "Tu cuenta": "Your account",
  "La foto": "The photo",
  "El lugar": "The place",
  "(listo)": "(done)",
  "(falta)": "(to do)",
  "Solo sirve para limitar cuántos reportes envía cada persona. VIGÍA no guarda tu nombre ni tu correo.":
    "It is only used to limit how many reports each person sends. VIGÍA does not store your name or your email.",
  "Tiene que ser tuya y de este momento: no una noticia ni una foto reenviada. No se guarda: la IA la revisa y se descarta.":
    "It must be yours and from right now: not a news image or a forwarded photo. It is not stored: the AI checks it and it is discarded.",
  "En el mapa público el punto se muestra aproximado (unos 100 m).":
    "On the public map the point is shown approximately (about 100 m).",
  "Tu reporte queda en el mapa como «no verificado». VIGÍA nunca ordena evacuar ni reemplaza las alertas oficiales.":
    "Your report stays on the map as “unverified”. VIGÍA never orders an evacuation and does not replace official alerts.",
  "Enviar reporte": "Send report",
  "Sesión iniciada como <b>{nombre}</b>": "Signed in as <b>{nombre}</b>",
  "Sesión iniciada con Google": "Signed in with Google",
  "Cerrar sesión": "Sign out",
  "Sesión iniciada.": "Signed in.",
  "Sesión cerrada.": "Signed out.",
  "Cargando el botón de Google…": "Loading the Google button…",
  "No se pudo cargar el inicio de sesión de Google. Revisa tu conexión o desactiva el bloqueador de anuncios en esta página.":
    "Google sign-in could not be loaded. Check your connection or turn off the ad blocker on this page.",
  "Tomar foto": "Take a photo",
  "Tomar otra": "Take another",
  "Elegir de la galería": "Choose from gallery",
  "Elegir una foto": "Choose a photo",
  "Elegir otra foto": "Choose another photo",
  "Vista previa de tu foto": "Preview of your photo",
  "Preparando la foto…": "Preparing the photo…",
  "Foto lista.": "Photo ready.",
  "No se pudo leer esa foto. Prueba con otra (JPG o PNG).": "That photo could not be read. Try another one (JPG or PNG).",
  "Usar mi ubicación": "Use my location",
  "Buscando tu ubicación…": "Finding your location…",
  "Marcar en el mapa": "Mark on the map",
  "Ajustar en el mapa": "Adjust on the map",
  "tu ubicación (precisión ± {m} m)": "your location (accuracy ± {m} m)",
  "marcado en el mapa": "marked on the map",
  "Lugar marcado.": "Place marked.",
  "La ubicación es poco precisa. Mejor ajústala en el mapa.": "The location is not very accurate. Better adjust it on the map.",
  "Este navegador no puede dar tu ubicación en esta página. Marca el lugar en el mapa.":
    "This browser cannot give your location on this page. Mark the place on the map.",
  "No diste permiso para usar tu ubicación. Actívalo en el navegador o marca el lugar en el mapa.":
    "You did not allow the use of your location. Turn it on in the browser or mark the place on the map.",
  "No se pudo saber dónde estás. Marca el lugar en el mapa.": "Your position could not be found. Mark the place on the map.",
  "La ubicación tardó demasiado. Inténtalo otra vez o marca el lugar en el mapa.":
    "The location took too long. Try again or mark the place on the map.",
  "Marcar el lugar del reporte": "Mark the place of the report",
  "Toca el mapa donde ocurre": "Tap the map where it is happening",
  "Arrastra el marcador para afinar": "Drag the marker to adjust",
  "Usar el centro del mapa": "Use the centre of the map",
  "Confirmar lugar": "Confirm place",
  "Marcador del lugar. Muévelo con las flechas del teclado.": "Place marker. Move it with the arrow keys.",
  "Falta iniciar sesión con Google.": "You still need to sign in with Google.",
  "Falta la foto.": "The photo is missing.",
  "Falta marcar el lugar.": "The place is missing.",
  "Tu sesión de Google venció. Inicia sesión otra vez y vuelve a enviar.":
    "Your Google session expired. Sign in again and resend.",
  "La IA está revisando la foto…": "The AI is checking the photo…",
  "Puede tardar unos 10 segundos. No cierres esta ventana.": "It can take about 10 seconds. Do not close this window.",
  "No hay conexión con VIGÍA: tu reporte no se envió. Revisa tu internet y vuelve a intentar.":
    "No connection to VIGÍA: your report was not sent. Check your internet and try again.",
  "La foto pesa demasiado. Toma otra o elige una más liviana.": "The photo is too large. Take another one or choose a smaller one.",
  "Ese archivo no es una foto que se pueda leer. Usa una en JPG, PNG o WebP.":
    "That file is not a photo that can be read. Use a JPG, PNG or WebP.",
  "Ya enviaste varios reportes hace poco. Espera un rato para enviar otro.":
    "You have sent several reports recently. Wait a while before sending another one.",
  "El reporte desde la web no está disponible en este momento. Inténtalo otra vez en un minuto.":
    "Reporting from the web is not available right now. Try again in a minute.",
  "El lugar o la fecha no son válidos. Vuelve a marcar el lugar.": "The place or the date is not valid. Mark the place again.",
  "No se pudo enviar el reporte. Inténtalo otra vez.": "The report could not be sent. Try again.",
  "Si hay peligro, llama:": "If there is danger, call:",
  "No se pudo conectar con VIGÍA. Revisa tu internet.": "Could not connect to VIGÍA. Check your internet.",
  "En esta instalación no está activado el inicio de sesión con Google, así que todavía no se puede reportar desde la web.":
    "Google sign-in is not turned on in this installation, so reporting from the web is not available yet.",
  "Puedes reportar por Telegram: envíale al bot una foto tomada por ti y después tu ubicación.":
    "You can report through Telegram: send the bot a photo you took yourself and then your location.",
  "Abrir Telegram": "Open Telegram",
  "Resultado": "Result",
  "No se pudo revisar la foto": "The photo could not be checked",
  "La IA no respondió en este momento, así que no se avisó a nadie. Inténtalo otra vez en unos minutos.":
    "The AI did not answer right now, so nobody was notified. Try again in a few minutes.",
  "Fuera de Lurigancho-Chosica": "Outside Lurigancho-Chosica",
  "Ese punto está fuera del distrito y VIGÍA solo cubre Lurigancho-Chosica. No se avisó a nadie.":
    "That point is outside the district and VIGÍA only covers Lurigancho-Chosica. Nobody was notified.",
  "No se pudo usar esa imagen": "That image could not be used",
  "Parece una captura de pantalla o la foto de un noticiero. Para reportar, toma tú la foto en el lugar. No se avisó a nadie.":
    "It looks like a screenshot or a photo of a news broadcast. To report, take the photo yourself on the spot. Nobody was notified.",
  "No se aceptó el reporte. No se avisó a nadie.": "The report was not accepted. Nobody was notified.",
  "Sin aviso a vecinos": "No notice to neighbours",      // "Sin aviso", a secas, es la lectura del SENAMHI en la barra
  "Aviso de vecino": "Neighbour notice",
  "Alerta comunitaria": "Community alert",
  "En la foto no se ve un huaico ni una inundación, así que no se avisó a nadie.":
    "The photo does not show a debris flow or a flood, so nobody was notified.",
  "No se avisó a otros vecinos.": "Other neighbours were not notified.",
  "No se repitió el aviso a los vecinos.": "The notice to the neighbours was not repeated.",
  "Todavía no hay suscriptores aguas abajo de ese punto, así que no se avisó a nadie.":
    "There are no subscribers downstream of that point yet, so nobody was notified.",
  "Se avisó a 1 suscriptor aguas abajo, en {sectores}.": "1 subscriber downstream was notified, in {sectores}.",
  "Se avisó a {n} suscriptores aguas abajo, en {sectores}.": "{n} subscribers downstream were notified, in {sectores}.",
  "El aviso era para {m} suscriptores aguas abajo ({sectores}), pero por Telegram solo se pudo entregar a {n}.":
    "The notice was for {m} subscribers downstream ({sectores}), but Telegram could only deliver it to {n}.",
  "Lo que vio la IA": "What the AI saw",
  "Dónde": "Where",
  "Por qué": "Why",
  "Huaico": "Debris flow",
  "Inundación": "Flood",
  "Ni huaico ni inundación": "No debris flow or flood",
  "gravedad baja": "low severity",
  "gravedad media": "medium severity",
  "gravedad alta": "high severity",
  "Tu reporte quedó en el mapa como «no verificado»: ninguna autoridad lo ha confirmado.":
    "Your report is on the map as “unverified”: no authority has confirmed it.",
  "Si estás cerca del cauce, aléjate hacia una zona alta.": "If you are near the channel, move to higher ground.",
  "Ver en el mapa": "See on the map",
  "Enviar otro": "Send another",
  // El reporte guiado: los tres pasos
  "Paso {n} de 3": "Step {n} of 3",
  "Foto": "Photo",
  "Lugar": "Place",
  "Atrás": "Back",
  "Siguiente": "Next",
  "Toma una foto": "Take a photo",
  "Muestra el huaico o la inundación. Tiene que ser tuya y de este momento.":
    "Show the debris flow or the flood. It must be yours and from right now.",
  "No sirve una noticia ni una foto reenviada. La foto no se guarda: la IA la revisa y se descarta.":
    "A news image or a forwarded photo will not do. The photo is not stored: the AI checks it and it is discarded.",
  "Marca el lugar": "Mark the place",
  "Di dónde está ocurriendo: usa tu ubicación o toca el mapa.": "Say where it is happening: use your location or tap the map.",
  "Envía tu reporte": "Send your report",
  "La IA revisa la foto. Si ve un huaico o una inundación, VIGÍA avisa a los vecinos suscritos aguas abajo.":
    "The AI checks the photo. If it sees a debris flow or a flood, VIGÍA notifies the subscribed neighbours downstream.",
  "Para enviar, inicia sesión con Google.": "To send, sign in with Google.",
  // La pantalla final
  "Qué pasó con tu reporte": "What happened to your report",
  "La IA no pudo revisar la foto.": "The AI could not check the photo.",
  "La foto no se revisó: el punto está fuera del distrito.": "The photo was not checked: the point is outside the district.",
  "La IA revisó la foto.": "The AI checked the photo.",
  "Se ubicó el cauce más cercano.": "The nearest channel was found.",
  "No hay un cauce confirmado cerca de ese punto.": "There is no confirmed channel near that point.",
  "Se avisó a los vecinos aguas abajo.": "The neighbours downstream were notified.",
  "No se avisó a nadie.": "Nobody was notified.",
  "La foto no se guardó.": "The photo was not stored.",
  "Si el reporte se acepta, la foto se guarda 7 días en privado. Queda en Comunidad como «sin verificar».":
    "If the report is accepted, the photo is stored privately for 7 days. It stays in Community as “unverified”.",
  "La foto se guardó en privado para que los vecinos la vean en Comunidad. Se borra a los 7 días.":
    "The photo was stored privately so that neighbours can see it in Community. It is deleted after 7 days.",
  "No sirve una noticia ni una foto reenviada. Si es un huaico o una inundación, se guarda 7 días en privado para Comunidad.":
    "A news image or a forwarded photo will not do. If it shows a debris flow or a flood, it is stored privately for 7 days for Community.",
  "Sesión iniciada con tu cuenta de VIGÍA": "Signed in with your VIGÍA account",
  "Para enviar, entra a tu cuenta.": "To send, sign in to your account.",
  "Entrar a mi cuenta": "Sign in to my account",
  "Falta entrar a tu cuenta.": "You still need to sign in to your account.",
  "Tu sesión venció. Entra otra vez a tu cuenta y vuelve a enviar.": "Your session expired. Sign in to your account again and resend.",
  // La práctica
  "Práctica de reporte": "Report practice",
  "Práctica · no se envía nada": "Practice · nothing is sent",
  "En un reporte de verdad tomas tú la foto, en el lugar. Aquí usas una imagen de ejemplo.":
    "In a real report you take the photo yourself, on the spot. Here you use an example image.",
  "En un reporte de verdad usas tu ubicación o tocas el mapa. Aquí usas un lugar de ejemplo.":
    "In a real report you use your location or tap the map. Here you use an example place.",
  "En un reporte de verdad, aquí inicias sesión con Google y envías. Ahora no se envía nada.":
    "In a real report, this is where you sign in with Google and send. Nothing is sent now.",
  "Usar la imagen de ejemplo": "Use the example image",
  "Imagen de ejemplo": "Example image",
  "Imagen de ejemplo: dibujo de un huaico que baja por una quebrada": "Example image: drawing of a debris flow coming down a ravine",
  "Imagen de ejemplo lista.": "Example image ready.",
  "Usar el lugar de ejemplo": "Use the example place",
  "Lugar de ejemplo": "Example place",
  "Lugar de ejemplo: parte alta de la quebrada Pedregal.": "Example place: upper part of the Pedregal ravine.",
  "Lugar de ejemplo marcado.": "Example place marked.",
  "Enviar práctica": "Send practice",
  "La IA revisaría la foto aquí": "The AI would check the photo here",
  "En un reporte de verdad tarda unos 10 segundos. Ahora no se envía nada.": "In a real report it takes about 10 seconds. Nothing is sent now.",
  "Práctica terminada": "Practice finished",
  "No se envió nada. La imagen y el lugar eran de ejemplo.": "Nothing was sent. The image and the place were examples.",
  "Qué pasa con un reporte de verdad": "What happens with a real report",
  "La IA revisa la foto. Tarda unos 10 segundos.": "The AI checks the photo. It takes about 10 seconds.",
  "Si ve un huaico o una inundación junto a un cauce, VIGÍA avisa a los vecinos suscritos.":
    "If it sees a debris flow or a flood next to a channel, VIGÍA notifies the subscribed neighbours.",
  "El aviso solo va aguas abajo de la misma quebrada.": "The notice only goes downstream along the same ravine.",
  "Una foto reenviada o una captura de pantalla no avisa a nadie.": "A forwarded photo or a screenshot notifies nobody.",
  "Si la IA no responde, tampoco se avisa a nadie.": "If the AI does not answer, nobody is notified either.",
  "La foto no se guarda. El reporte queda en el mapa como «no verificado».":
    "The photo is not stored. The report stays on the map as “unverified”.",
  "Repetir la práctica": "Repeat the practice",
});

(() => {
  const CLAVE_SESION = "vigia_sesion_google";
  const LADO_MAXIMO_PX = 1600, CALIDAD_JPG = 0.85;
  const SEGUNDOS_DE_ESPERA = 75;       // el servidor puede tardar: Gemini reintenta y cambia de modelo antes de rendirse
  const PRECISION_POBRE_M = 300;       // el servidor solo asigna un reporte a un cauce si está a menos de 300 m
  const GOOGLE = "https://accounts.google.com/gsi/client";
  const TELEFONOS = [["115", "Defensa Civil"], ["116", "Bomberos"], ["105", "Policía"]];
  const PASOS = ["foto", "lugar", "enviar"];
  // La práctica: un dibujo propio y un punto de la parte alta de la quebrada Pedregal. De aquí no sale nada
  const EJEMPLO = { imagen: "/static/ejemplo-reporte.svg", lat: -11.9221, lon: -76.7023 };
  const SEGUNDOS_DE_PRACTICA = 1.6;    // lo que dura en la práctica la pantalla "la IA revisaría la foto aquí"

  const icono = trazo => `<svg viewBox="0 0 24 24" aria-hidden="true">${trazo}</svg>`;
  const EQUIS = `<path d="M6 6l12 12M18 6 6 18"/>`;
  const VISTO = `<path d="m5.5 12.5 4.2 4.2L18.5 8"/>`;
  const CAMARA = `<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>`;
  const IMAGEN = `<rect x="4" y="5" width="16" height="14" rx="2"/><path d="m4 16 4.5-4.5 4 4 2.5-2.5 5 5"/><circle cx="15" cy="9.5" r="1.3"/>`;
  const MIRA = `<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>`;
  const PIN = `<path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>`;
  const AVION = `<path d="M20.5 4.5 3.5 11l5.5 2 2 5.5 3-4 4.5 3z"/>`;
  const ATRAS = `<path d="M15 5l-7 7 7 7"/>`;
  const ADELANTE = `<path d="m9 5 7 7-7 7"/>`;
  const BIRRETE = `<path d="m3 9.5 9-4.5 9 4.5-9 4.5z"/><path d="M7 12v4c1.5 1.4 3.2 2 5 2s3.5-.6 5-2v-4M21 9.5v5"/>`;

  const $ = id => document.getElementById(id);
  const boton = $("reportar-boton");
  let dialogo = null, barra = null;      // se crean la primera vez que se abre
  const e = {
    config: undefined,                   // lo que dice /api/config (null = no se pudo preguntar)
    tokenEnMemoria: null,                // la sesión, si el navegador no deja usar sessionStorage
    google: null, googleIniciado: false, // el script de Google: se pide una sola vez
    foto: null, vista: "",               // la foto ya reducida (Blob) y su dirección para mostrarla
    punto: null,                         // { lat, lon, origen: "gps" | "mapa" | "ejemplo", precision }
    paso: 1,                             // el paso que se ve: 1 la foto, 2 el lugar, 3 enviar
    practica: false, alTerminar: null,   // modo práctica (no se envía nada) y a quién avisar cuando se completa
    ocupado: false,                      // se está enviando
    enviado: null, resultado: null,      // el punto que se envió y lo que respondió el servidor
    buscando: false,                     // se le está pidiendo la ubicación al navegador
    eligiendo: false, antes: null, marcador: null, bajo: null,   // mientras se marca el lugar en el mapa
  };
  const fechaDeSimulacion = () => typeof fechaSim === "string" ? fechaSim : "";
  const telefonos = () => `<div class="rep-tel">${TELEFONOS.map(([numero, quien]) =>
    `<a href="tel:${numero}"><b>${numero}</b><span>${t(quien)}</span></a>`).join("")}</div>`;
  const decir = texto => { const p = $("rep-estado"); if (p) p.textContent = texto; };   // lo lee el lector de pantalla

  // ----- Sesión de Google -----
  // La parte del medio del token, sin comprobar nada: solo para mostrar el nombre y saber cuándo vence.
  // Quien comprueba que el token es de verdad es el servidor, con Google.
  function leerToken(token) {
    try {
      const base = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base), c => c.charCodeAt(0))));
    } catch (error) { return null; }
  }
  function sesion() {                    // { token, nombre } o null si no hay o ya venció
    let token = e.tokenEnMemoria;
    try { token = sessionStorage.getItem(CLAVE_SESION) || token; } catch (error) { /* modo privado */ }
    const datos = token && leerToken(token);
    if (!datos || !datos.exp || datos.exp * 1000 < Date.now() + 30000) { if (token) cerrarSesion(false); return null; }
    return { token, nombre: datos.given_name || String(datos.name || "").split(" ")[0] };
  }
  function guardarSesion(token) {
    e.tokenEnMemoria = token;
    try { sessionStorage.setItem(CLAVE_SESION, token); } catch (error) { /* queda en memoria */ }
  }
  function cerrarSesion(aProposito = true) {
    e.tokenEnMemoria = null;
    try { sessionStorage.removeItem(CLAVE_SESION); } catch (error) { /* nada que borrar */ }
    if (aProposito) window.google?.accounts?.id?.disableAutoSelect();   // que Google no vuelva a entrar solo
  }
  function cargarGoogle() {
    // Sin Google en esta instalación, o con la cuenta de VIGÍA ya iniciada, no se le pide nada a Google
    if (!e.config?.google_client_id || cuenta()) return Promise.reject(new Error("no hace falta Google"));
    if (window.google?.accounts?.id) return Promise.resolve();
    e.google ||= new Promise((listo, fallo) => {
      const script = document.createElement("script");
      script.src = GOOGLE;
      script.async = true;
      const noCargo = () => { script.remove(); e.google = null; fallo(new Error("Google no cargó")); };   // "Reintentar" lo pide de nuevo
      script.onload = () => window.google?.accounts?.id ? listo() : noCargo();
      script.onerror = noCargo;
      document.head.appendChild(script);
    });
    return e.google;
  }
  function alIniciarSesion(respuesta) {
    if (!respuesta?.credential) return;
    guardarSesion(respuesta.credential);
    if (e.practica || !dialogo?.open) return;
    pintarSesion();
    quitarError();
    decir(t("Sesión iniciada."));
    $("rep-enviar")?.focus();                              // ya se puede enviar
  }
  // La cuenta de VIGÍA (web/cuenta.js), si la persona ya entró: con ella no hace falta la sesión de Google
  const cuenta = () => window.CUENTA?.sesion?.() || null;
  function pintarSesion(mensaje = "") {
    const caja = $("rep-sesion"), s = sesion();
    if (e.paso === 3) pintarPie();                         // "Enviar reporte" solo aparece con la sesión iniciada
    if (cuenta()) {
      caja.innerHTML = `${mensaje ? `<p class="aviso-caja" role="alert">${esc(mensaje)}</p>` : ""}
        <p class="rep-hecho">${icono(VISTO)}<span>${t("Sesión iniciada con tu cuenta de VIGÍA")}</span></p>`;
      return;
    }
    if (!s && !e.config?.google_client_id) {               // aquí no hay Google: solo se entra con la cuenta
      caja.innerHTML = `${mensaje ? `<p class="aviso-caja" role="alert">${esc(mensaje)}</p>` : ""}
        <p class="rep-pedir"><b>${t("Para enviar, entra a tu cuenta.")}</b></p>
        <button type="button" class="boton" data-accion="cuenta">${t("Entrar a mi cuenta")}</button>
        <p class="nota">${t("Solo sirve para limitar cuántos reportes envía cada persona. VIGÍA no guarda tu nombre ni tu correo.")}</p>`;
      return;
    }
    if (s) {
      caja.innerHTML = `<p class="rep-hecho">${icono(VISTO)}<span>${s.nombre ? t("Sesión iniciada como <b>{nombre}</b>", { nombre: esc(s.nombre) })
                                                                             : t("Sesión iniciada con Google")}</span></p>
        <button type="button" class="enlace" data-accion="salir">${t("Cerrar sesión")}</button>`;
      return;
    }
    caja.innerHTML = `${mensaje ? `<p class="aviso-caja" role="alert">${esc(mensaje)}</p>` : ""}
      <p class="rep-pedir"><b>${t("Para enviar, inicia sesión con Google.")}</b></p>
      <div class="rep-google" id="rep-google"></div><p class="nota" id="rep-google-estado">${t("Cargando el botón de Google…")}</p>
      <p class="nota">${t("Solo sirve para limitar cuántos reportes envía cada persona. VIGÍA no guarda tu nombre ni tu correo.")}</p>`;
    cargarGoogle().then(() => {
      const sitio = $("rep-google");
      if (!sitio || sesion()) return;                     // mientras cargaba se cerró o ya se inició sesión
      if (!e.googleIniciado) {
        google.accounts.id.initialize({ client_id: e.config.google_client_id, callback: alIniciarSesion, auto_select: false });
        e.googleIniciado = true;
      }
      google.accounts.id.renderButton(sitio, { type: "standard", theme: "filled_black", size: "large", shape: "pill",
        text: "signin_with", logo_alignment: "left", locale: VIGIA.idioma,
        width: Math.max(200, Math.min(320, Math.round(caja.clientWidth))) });
      $("rep-google-estado")?.remove();
    }).catch(() => {
      const estado = $("rep-google-estado");
      if (estado) estado.outerHTML = `<p class="aviso-caja" role="alert">${t("No se pudo cargar el inicio de sesión de Google. Revisa tu conexión o desactiva el bloqueador de anuncios en esta página.")}</p>
        <button type="button" class="boton secundario" data-accion="google">${t("Reintentar")}</button>`;
    });
  }

  // ----- La foto -----
  // La reduce a 1600 px y la vuelve a guardar como JPG: así pesa poco y no lleva los datos de la cámara
  async function reducir(archivo) {
    const direccion = URL.createObjectURL(archivo);
    try {
      const imagen = new Image();
      imagen.src = direccion;
      await imagen.decode();
      const escala = Math.min(1, LADO_MAXIMO_PX / Math.max(imagen.naturalWidth, imagen.naturalHeight));
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
      lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
      lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
      const foto = await new Promise(lista => lienzo.toBlob(lista, "image/jpeg", CALIDAD_JPG));
      if (!foto) throw new Error("no se pudo guardar la imagen");
      return foto;
    } finally { URL.revokeObjectURL(direccion); }
  }
  function ponerFoto(foto, vista = "") {      // en la práctica: ponerFoto("ejemplo", la dirección del dibujo)
    if (e.vista.startsWith("blob:")) URL.revokeObjectURL(e.vista);
    e.foto = foto;
    e.vista = !foto ? "" : vista || URL.createObjectURL(foto);
  }
  async function alElegirFoto(archivo) {
    if (!archivo) return;
    decir(t("Preparando la foto…"));
    let mensaje = "";
    try {
      ponerFoto(await reducir(archivo));
      quitarError();
      decir(t("Foto lista."));
    } catch (error) {
      mensaje = t("No se pudo leer esa foto. Prueba con otra (JPG o PNG).");
      decir("");
    }
    pintarFoto(mensaje);
    ($("rep-seguir") || $("rep-foto").querySelector("button"))?.focus();   // con la foto lista, lo que sigue es "Siguiente"
  }
  function pedirFoto(conCamara) {
    const archivo = $("rep-archivo");
    if (conCamara) archivo.setAttribute("capture", "environment"); else archivo.removeAttribute("capture");
    archivo.click();
  }
  function pintarFoto(mensaje = "") {
    const hay = !!e.foto, uno = hay ? " secundario" : "";  // con la foto lista, la acción principal pasa a ser "Siguiente"
    let botones;
    if (e.practica) botones = hay ? "" : `<button type="button" class="boton" data-accion="foto-ejemplo">${icono(IMAGEN)}${t("Usar la imagen de ejemplo")}</button>`;
    // En celular: la cámara de frente o la galería (quien ya se alejó del cauce manda la foto que tomó hace un momento)
    else if (matchMedia("(pointer: coarse)").matches)
      botones = `<button type="button" class="boton${uno}" data-accion="camara">${icono(CAMARA)}${hay ? t("Tomar otra") : t("Tomar foto")}</button>
         <button type="button" class="boton secundario" data-accion="galeria">${icono(IMAGEN)}${t("Elegir de la galería")}</button>`;
    else botones = `<button type="button" class="boton${uno}" data-accion="galeria">${icono(IMAGEN)}${hay ? t("Elegir otra foto") : t("Elegir una foto")}</button>`;
    const vista = !hay ? "" : e.practica
      ? `<figure class="rep-figura"><img class="rep-vista" src="${e.vista}" alt="${t("Imagen de ejemplo: dibujo de un huaico que baja por una quebrada")}">
           <figcaption>${t("Imagen de ejemplo")}</figcaption></figure>`
      : `<img class="rep-vista" src="${e.vista}" alt="${t("Vista previa de tu foto")}">`;
    $("rep-foto").innerHTML = `${vista}
      ${botones ? `<div class="rep-botones">${botones}</div>` : ""}
      ${mensaje ? `<p class="aviso-caja" role="alert">${esc(mensaje)}</p>` : ""}`;
    if (e.paso === 1) pintarPie();
  }

  // ----- El lugar -----
  function pintarLugar(mensaje = "") {
    const p = e.punto, buscando = e.buscando, uno = p ? " secundario" : "";   // con el lugar marcado, lo principal es "Siguiente"
    let donde = "", botones;
    if (e.practica) {
      donde = p ? `<p class="rep-hecho">${icono(VISTO)}<span>${t("Lugar de ejemplo: parte alta de la quebrada Pedregal.")}</span></p>` : "";
      botones = p ? "" : `<button type="button" class="boton" data-accion="lugar-ejemplo">${icono(PIN)}${t("Usar el lugar de ejemplo")}</button>`;
    } else {
      if (p) {
        const origen = p.origen === "gps" ? t("tu ubicación (precisión ± {m} m)", { m: Math.round(p.precision) }) : t("marcado en el mapa");
        donde = `<p class="rep-hecho">${icono(VISTO)}<span>${t("Lugar marcado.")}</span><span class="dato">${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} · ${origen}</span></p>`;
        if (p.origen === "gps" && p.precision > PRECISION_POBRE_M)
          donde += `<p class="aviso-caja">${t("La ubicación es poco precisa. Mejor ajústala en el mapa.")}</p>`;
      }
      botones = `<button type="button" class="boton${uno}" data-accion="gps"${buscando ? ` aria-disabled="true"` : ""}>${icono(MIRA)}${buscando ? t("Buscando tu ubicación…") : t("Usar mi ubicación")}</button>
        <button type="button" class="boton secundario" data-accion="mapa">${icono(PIN)}${p ? t("Ajustar en el mapa") : t("Marcar en el mapa")}</button>`;
    }
    $("rep-lugar").innerHTML = `${donde}${botones ? `<div class="rep-botones">${botones}</div>` : ""}
      ${mensaje ? `<p class="aviso-caja" role="alert">${esc(mensaje)}</p>` : ""}`;
    if (e.paso === 2) pintarPie();
  }
  function usarUbicacion() {
    if (e.buscando) return;
    if (!navigator.geolocation || !isSecureContext) {
      pintarLugar(t("Este navegador no puede dar tu ubicación en esta página. Marca el lugar en el mapa."));
      return $("rep-lugar").querySelector("[data-accion=mapa]").focus();
    }
    e.buscando = true;
    pintarLugar();
    $("rep-lugar").querySelector("[data-accion=gps]").focus();   // el botón se volvió a dibujar: que no se pierda el foco
    decir(t("Buscando tu ubicación…"));
    // el foco solo se mueve si la persona sigue en este paso (pudo irse a elegir la foto mientras tanto)
    const sigueAqui = () => $("rep-lugar").contains(document.activeElement);
    navigator.geolocation.getCurrentPosition(lugar => {
      const aqui = sigueAqui();
      e.buscando = false;
      e.punto = { lat: lugar.coords.latitude, lon: lugar.coords.longitude, origen: "gps", precision: lugar.coords.accuracy };
      pintarLugar();
      quitarError();
      decir(t("Lugar marcado."));
      if (aqui) ($("rep-seguir") || $("rep-lugar").querySelector("button")).focus();
    }, error => {
      const aqui = sigueAqui();
      e.buscando = false;
      decir("");
      pintarLugar({ 1: t("No diste permiso para usar tu ubicación. Actívalo en el navegador o marca el lugar en el mapa."),
                    3: t("La ubicación tardó demasiado. Inténtalo otra vez o marca el lugar en el mapa.") }[error.code]
                  || t("No se pudo saber dónde estás. Marca el lugar en el mapa."));
      if (aqui) $("rep-lugar").querySelector("[data-accion=mapa]").focus();
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }

  // ----- Marcar el lugar en el mapa -----
  // El diálogo se cierra un momento (un diálogo abierto no deja tocar lo de atrás) y sale una barra sobre el mapa.
  // Mientras tanto los toques en el mapa solo mueven el marcador: no abren globos ni seleccionan sectores.
  function elegirEnMapa() {
    e.eligiendo = true;
    e.antes = e.punto;
    dialogo.close();
    e.vistaAntes = document.body.dataset.vista;           // si se abrió desde "Mi zona", al terminar se vuelve ahí
    irA("mapa", { historial: false });
    if (esCelular()) abrirPanel(null);
    document.querySelectorAll(".maplibregl-popup").forEach(globo => globo.remove());
    const cartel = $("cartel");                           // en simulación, la barra va debajo del cartel amarillo
    barra.style.top = cartel && !cartel.hidden ? `${cartel.offsetTop + cartel.offsetHeight + 8}px` : "";
    barra.hidden = false;
    mapa.getContainer().classList.add("rep-eligiendo");
    mapa.getCanvasContainer().addEventListener("pointerdown", alBajar, true);
    mapa.getCanvasContainer().addEventListener("click", alTocarMapa, true);
    document.addEventListener("keydown", alTeclear, true);
    if (e.punto) {
      ponerMarcador({ lng: e.punto.lon, lat: e.punto.lat });
      mapa.easeTo({ center: [e.punto.lon, e.punto.lat], zoom: Math.max(mapa.getZoom(), 15), padding: margen(),
                    duration: VIGIA.pocoMovimiento() ? 0 : 700 });
    }
    pintarBarra();
    barra.focus();
  }
  function terminarDeElegir(confirmado) {
    mapa.getContainer().classList.remove("rep-eligiendo");
    mapa.getCanvasContainer().removeEventListener("pointerdown", alBajar, true);
    mapa.getCanvasContainer().removeEventListener("click", alTocarMapa, true);
    document.removeEventListener("keydown", alTeclear, true);
    if (confirmado && e.marcador) {
      const p = e.marcador.getLngLat();
      e.punto = { lat: p.lat, lon: p.lng, origen: "mapa" };
    } else e.punto = e.antes;
    e.marcador?.remove();
    e.marcador = null;
    e.eligiendo = false;
    barra.hidden = true;
    if (e.vistaAntes && e.vistaAntes !== "mapa") irA(e.vistaAntes, { historial: false });
    dialogo.showModal();
    pintarLugar();
    if (confirmado) { quitarError(); decir(t("Lugar marcado.")); }
    ((confirmado && $("rep-seguir")) || $("rep-lugar").querySelector("[data-accion=mapa]"))?.focus();
  }
  function ponerMarcador(lugar) {
    if (!e.marcador) {
      const pin = document.createElement("div");
      pin.className = "rep-marcador";
      pin.tabIndex = 0;
      pin.setAttribute("role", "application");
      pin.setAttribute("aria-label", t("Marcador del lugar. Muévelo con las flechas del teclado."));
      pin.innerHTML = `<svg viewBox="0 0 34 44" aria-hidden="true">
        <path style="fill:var(--agua);stroke:var(--sobre-agua);stroke-width:2" d="M17 42S3 27.5 3 16.5a14 14 0 0 1 28 0C31 27.5 17 42 17 42z"/>
        <circle style="fill:var(--sobre-agua);stroke:none" cx="17" cy="16.5" r="5"/></svg>`;
      pin.addEventListener("keydown", tecla => {           // con teclado: flechas (con Mayúsculas, pasos largos)
        const paso = tecla.shiftKey ? 40 : 8;
        const mover = { ArrowUp: [0, -paso], ArrowDown: [0, paso], ArrowLeft: [-paso, 0], ArrowRight: [paso, 0] }[tecla.key];
        if (!mover) return;
        tecla.preventDefault();
        tecla.stopPropagation();                           // que las flechas no muevan además el mapa
        const donde = mapa.project(e.marcador.getLngLat());
        ponerMarcador(mapa.unproject([donde.x + mover[0], donde.y + mover[1]]));
      });
      e.marcador = new maplibregl.Marker({ element: pin, draggable: true, anchor: "bottom" }).setLngLat(lugar).addTo(mapa);
      e.marcador.on("dragend", pintarBarra);
    } else e.marcador.setLngLat(lugar);
    pintarBarra();
  }
  function alBajar(toque) { e.bajo = [toque.clientX, toque.clientY]; }
  function alTocarMapa(toque) {
    if (toque.target !== mapa.getCanvas()) return;         // el marcador y los botones del mapa siguen funcionando
    toque.stopPropagation();                               // la página no se entera: ni globos ni sectores seleccionados
    if (e.bajo && Math.hypot(toque.clientX - e.bajo[0], toque.clientY - e.bajo[1]) > 6) return;   // fue arrastrar el mapa
    const caja = mapa.getCanvas().getBoundingClientRect();
    // con la letra agrandada el mapa no cambia de tamaño, pero por si acaso se convierte a la medida del mapa
    const ancho = mapa.getCanvas().clientWidth || caja.width, alto = mapa.getCanvas().clientHeight || caja.height;
    ponerMarcador(mapa.unproject([(toque.clientX - caja.left) * ancho / caja.width, (toque.clientY - caja.top) * alto / caja.height]));
  }
  function alTeclear(tecla) {
    if (tecla.key !== "Escape" || !e.eligiendo) return;
    tecla.preventDefault();
    tecla.stopPropagation();
    // un instante después: si el diálogo se abre con esta misma pulsación, el navegador lo cierra con ella
    setTimeout(() => e.eligiendo && terminarDeElegir(false), 0);
  }
  function pintarBarra() {
    const p = e.marcador?.getLngLat();
    $("rep-elegir-donde").innerHTML = p
      ? `<b class="dato">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</b><span>${t("Arrastra el marcador para afinar")}</span>`
      : `<b>${t("Toca el mapa donde ocurre")}</b>`;
    $("rep-elegir-listo").disabled = !p;
    $("rep-elegir-centro").hidden = !!p;
  }

  // ----- Los tres pasos: foto, lugar y enviar -----
  // Se ve un paso a la vez. "Siguiente" aparece cuando el paso está hecho: así en cada pantalla hay una sola acción.
  const sinEtiquetas = html => String(html).replace(/<[^>]+>/g, "");
  const conPunto = texto => /[.:!?…]$/.test(texto) ? texto : texto + ".";
  // Los textos de cada paso: [título, ayuda, nota]. En la práctica dicen qué se haría en un reporte de verdad
  const textosDeLosPasos = () => e.practica ? {
    foto: [t("Toma una foto"), t("En un reporte de verdad tomas tú la foto, en el lugar. Aquí usas una imagen de ejemplo."), ""],
    lugar: [t("Marca el lugar"), t("En un reporte de verdad usas tu ubicación o tocas el mapa. Aquí usas un lugar de ejemplo."), ""],
    enviar: [t("Envía tu reporte"), t("En un reporte de verdad, aquí inicias sesión con Google y envías. Ahora no se envía nada."), ""],
  } : {
    foto: [t("Toma una foto"), t("Muestra el huaico o la inundación. Tiene que ser tuya y de este momento."),
           e.config?.fotos_comunidad      // esta instalación guarda 7 días las fotos de los reportes aceptados
             ? t("No sirve una noticia ni una foto reenviada. Si es un huaico o una inundación, se guarda 7 días en privado para Comunidad.")
             : t("No sirve una noticia ni una foto reenviada. La foto no se guarda: la IA la revisa y se descarta.")],
    lugar: [t("Marca el lugar"), t("Di dónde está ocurriendo: usa tu ubicación o toca el mapa."),
            t("En el mapa público el punto se muestra aproximado (unos 100 m).")],
    enviar: [t("Envía tu reporte"), t("La IA revisa la foto. Si ve un huaico o una inundación, VIGÍA avisa a los vecinos suscritos aguas abajo."),
             t("Tu reporte queda en el mapa como «no verificado». VIGÍA nunca ordena evacuar ni reemplaza las alertas oficiales.")],
  };
  function pintarTextos() {
    const textos = textosDeLosPasos();
    PASOS.forEach((id, i) => {
      const seccion = $("rep-paso-" + id), [titulo, ayuda, nota] = textos[id];
      seccion.querySelector("h3").innerHTML = `<span class="rep-sr">${t("Paso {n} de 3", { n: i + 1 })}: </span>${titulo}`;
      seccion.querySelector(".rep-ayuda").textContent = ayuda;
      const pie = seccion.querySelector(".rep-paso-nota");
      pie.textContent = nota;
      pie.hidden = !nota;
    });
  }
  // Lo que lee "Escuchar": lo que está escrito en el paso que se ve (o en la pantalla final)
  function paraOir() {
    const partes = [], final = !$("rep-resultado").hidden;
    if (e.practica) partes.push(t("Práctica · no se envía nada").replace(" ·", ":"));
    if (final) $("rep-resultado").querySelectorAll("h3, .rep-nivel p, .rep-traza li > div").forEach(x => partes.push(x.textContent));
    else {                                                 // el título de cada paso ya dice "Paso 2 de 3"
      if (e.paso === 1) partes.push(sinEtiquetas(t("<b>Si estás en peligro, no te quedes a tomar fotos.</b> Aléjate del cauce hacia una zona alta y llama:")) + " 115, 116, 105");
      $("rep-paso-" + PASOS[e.paso - 1]).querySelectorAll("h3, .rep-ayuda, .nota").forEach(x => { if (!x.hidden) partes.push(x.textContent); });
    }
    return partes.map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean).map(conPunto).join(" ");
  }
  const oir = guardar => VIGIA.hayVoz && typeof botonOir === "function" ? botonOir(paraOir, { guardar }) : null;
  function pintarAvance() {
    const n = e.paso, caja = $("rep-avance");
    caja.innerHTML = `<div class="rep-avance-fila"><span class="rotulo">${t("Paso {n} de 3", { n })}</span></div>
      <ol class="rep-etapas" aria-hidden="true">${[t("Foto"), t("Lugar"), t("Enviar")].map((nombre, i) =>
        `<li data-estado="${i + 1 < n ? "hecho" : i + 1 === n ? "actual" : "falta"}"><span>${i + 1 < n ? icono(VISTO) : ""}${nombre}</span></li>`).join("")}</ol>`;
    // Los textos de los pasos son fijos: su audio se guarda. (El resultado de un reporte de verdad cambia cada vez: ese no.)
    const boton = oir(true);
    if (boton) caja.firstElementChild.appendChild(boton);
  }
  // El pie: volver y, cuando el paso está hecho, seguir. En el último paso, enviar
  function pintarPie() {
    const n = e.paso, hecho = n === 1 ? !!e.foto : n === 2 ? !!e.punto : e.practica || !!sesion() || !!cuenta();
    $("rep-pie").innerHTML = (n === 1
        ? `<button type="button" class="boton secundario" data-accion="cerrar">${t("Cancelar")}</button>`
        : `<button type="button" class="boton secundario" data-accion="atras">${icono(ATRAS)}${t("Atrás")}</button>`)
      + (!hecho ? "" : n < 3
        ? `<button type="button" class="boton" id="rep-seguir" data-accion="seguir">${t("Siguiente")}${icono(ADELANTE)}</button>`
        : `<button type="button" class="boton" id="rep-enviar" data-accion="enviar">${icono(AVION)}${e.practica ? t("Enviar práctica") : t("Enviar reporte")}</button>`);
  }
  // Paso 3: lo que se va a enviar (la foto y el lugar, en pequeño) y la sesión de Google
  function pintarEnvio(mensaje = "") {
    const p = e.punto;
    $("rep-resumen").innerHTML = `<img src="${e.vista}" alt="">
      <ul><li>${icono(VISTO)}<span>${e.practica ? t("Imagen de ejemplo") : t("Foto lista.")}</span></li>
          <li>${icono(VISTO)}<span>${e.practica ? t("Lugar de ejemplo") : t("Lugar marcado.")}</span>${p && !e.practica ? `<span class="dato">${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}</span>` : ""}</li></ul>`;
    if (e.practica) { $("rep-sesion").innerHTML = ""; pintarPie(); }
    else pintarSesion(mensaje);
  }
  function pintarPaso({ foco = true } = {}) {
    const id = PASOS[e.paso - 1];
    VIGIA.callar();
    PASOS.forEach(paso => { $("rep-paso-" + paso).hidden = paso !== id; });
    $("rep-peligro").hidden = e.paso !== 1;                // antes de tomar la foto, el aviso completo
    $("rep-llamar").hidden = e.paso === 1;                 // en los otros pasos, los teléfonos al final
    if (e.paso === 3) pintarEnvio();
    pintarAvance();
    pintarPie();
    $("rep-cuerpo").scrollTop = 0;
    if (foco) $("rep-paso-" + id).querySelector("h3").focus();
  }
  function irAlPaso(n) {
    e.paso = Math.min(3, Math.max(1, n));
    quitarError();
    decir("");
    pintarPaso();
  }

  // ----- Enviar -----
  function mostrarError(mensaje) {                         // los teléfonos ya están a la vista en todos los pasos
    const caja = $("rep-error");
    caja.textContent = mensaje;
    caja.hidden = false;
    caja.scrollIntoView({ block: "nearest" });
  }
  function quitarError() { $("rep-error").hidden = true; }
  async function enviar() {
    if (e.practica) return enviarPractica();
    const deCuenta = cuenta() ? await window.CUENTA.token().catch(() => null) : null;
    const s = deCuenta ? { token: deCuenta } : sesion();
    const falta = !e.foto ? [1, () => pintarFoto(t("Falta la foto."))] : !e.punto ? [2, () => pintarLugar(t("Falta marcar el lugar."))]
                : !s ? [3, () => pintarSesion(e.config?.google_client_id ? t("Falta iniciar sesión con Google.") : t("Falta entrar a tu cuenta."))] : null;
    if (falta) {                                           // se lleva al paso que falta y se dice ahí
      irAlPaso(falta[0]);
      return falta[1]();
    }
    quitarError();
    VIGIA.callar();
    e.ocupado = true;
    e.enviado = e.punto;
    ver("espera");
    decir(t("La IA está revisando la foto…"));
    const corte = new AbortController(), plazo = setTimeout(() => corte.abort(), SEGUNDOS_DE_ESPERA * 1000);
    let respuesta = null, datos = null;
    try {
      respuesta = await fetch(`/api/reportar?lat=${e.punto.lat.toFixed(6)}&lon=${e.punto.lon.toFixed(6)}&fecha=${encodeURIComponent(fechaDeSimulacion())}`,
        { method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: "Bearer " + s.token }, body: e.foto, signal: corte.signal });
      datos = await respuesta.json().catch(() => null);
    } catch (error) { respuesta = null; }
    clearTimeout(plazo);
    e.ocupado = false;
    decir("");
    if (respuesta?.ok && datos) {
      e.resultado = datos;
      pintarResultado(datos);
      ver("resultado");
      $("rep-resultado-titulo").focus();
      if (typeof cargarAvisos === "function") cargarAvisos();   // la pestaña Avisos y los puntos del mapa
      return;
    }
    ver("form");
    const estado = respuesta?.status;
    if (estado === 401) {
      if (!deCuenta) cerrarSesion(false);
      irAlPaso(3);
      return pintarSesion(deCuenta ? t("Tu sesión venció. Entra otra vez a tu cuenta y vuelve a enviar.")
                                   : t("Tu sesión de Google venció. Inicia sesión otra vez y vuelve a enviar."));
    }
    // Lo que se puede arreglar se arregla en su paso: la foto en el 1 y el lugar en el 2
    irAlPaso(estado === 413 || estado === 415 ? 1 : estado === 400 || estado === 422 ? 2 : 3);
    mostrarError(
      !respuesta ? t("No hay conexión con VIGÍA: tu reporte no se envió. Revisa tu internet y vuelve a intentar.")
      : estado === 413 ? t("La foto pesa demasiado. Toma otra o elige una más liviana.")
      : estado === 415 ? t("Ese archivo no es una foto que se pueda leer. Usa una en JPG, PNG o WebP.")
      : estado === 429 ? t("Ya enviaste varios reportes hace poco. Espera un rato para enviar otro.")
      : estado === 503 ? t("El reporte desde la web no está disponible en este momento. Inténtalo otra vez en un minuto.")
      : estado === 400 || estado === 422 ? t("El lugar o la fecha no son válidos. Vuelve a marcar el lugar.")
      : t("No se pudo enviar el reporte. Inténtalo otra vez."));
  }
  // La práctica: se ve lo mismo que en un envío de verdad, pero de aquí no sale nada (ni al servidor ni a la IA)
  function enviarPractica() {
    VIGIA.callar();
    e.ocupado = true;
    ver("espera");
    decir(t("La IA revisaría la foto aquí"));
    setTimeout(() => {
      e.ocupado = false;
      decir("");
      if (!e.practica) return;
      e.resultado = { practica: true };
      pintarFinDePractica();
      ver("resultado");
      $("rep-resultado-titulo").focus();
      const avisar = e.alTerminar;                         // una sola vez, aunque después se repita la práctica
      e.alTerminar = null;
      if (typeof avisar === "function") { try { avisar(); } catch (error) { console.error(error); } }
    }, SEGUNDOS_DE_PRACTICA * 1000);
  }

  // ----- La pantalla final: qué pasó con el reporte -----
  const mayuscula = texto => texto ? texto[0].toUpperCase() + texto.slice(1) : "";
  // Una fila de "qué pasó": [se hizo o no, la frase, el detalle]. En la práctica, la marca es el número del paso
  const filaDeTraza = ([hecho, frase, detalle], i) => `<li data-hecho="${hecho ? "si" : "no"}">
    <i aria-hidden="true">${hecho === "numero" ? i + 1 : hecho ? icono(VISTO) : "–"}</i><div>${frase} ${detalle ? `<small>${detalle}</small>` : ""}</div></li>`;
  function ponerOir(guardar) {
    const boton = oir(guardar);
    if (boton) $("rep-resultado").querySelector(".rep-que-paso").appendChild(boton);
  }
  function pintarResultado(d) {
    const paleta = VIGIA.paleta(), foto = d.foto, sectores = esc((d.sectores || []).join(", "));
    const eran = Number(d.destinatarios) || 0, llegaron = Number(d.avisados) || 0;
    let titulo, color = "", que;
    if (d.estado === "error") {
      titulo = t("No se pudo revisar la foto");
      que = t("La IA no respondió en este momento, así que no se avisó a nadie. Inténtalo otra vez en unos minutos.");
    } else if (d.motivo === "fuera del distrito") {
      titulo = t("Fuera de Lurigancho-Chosica");
      que = t("Ese punto está fuera del distrito y VIGÍA solo cubre Lurigancho-Chosica. No se avisó a nadie.");
    } else if (d.estado !== "aceptado") {
      titulo = t("No se pudo usar esa imagen");
      que = /captura/.test(d.motivo || "")
        ? t("Parece una captura de pantalla o la foto de un noticiero. Para reportar, toma tú la foto en el lugar. No se avisó a nadie.")
        : t("No se aceptó el reporte. No se avisó a nadie.");
    } else {
      titulo = { "aviso de vecino": t("Aviso de vecino"), "alerta comunitaria": t("Alerta comunitaria") }[d.nivel] || t("Sin aviso a vecinos");
      color = { "aviso de vecino": paleta.avisoVecino, "alerta comunitaria": paleta.alertaComunitaria }[d.nivel] || "";
      if (d.hubo_aviso && !eran) que = t("Todavía no hay suscriptores aguas abajo de ese punto, así que no se avisó a nadie.");
      else if (d.hubo_aviso && llegaron < eran)
        que = t("El aviso era para {m} suscriptores aguas abajo ({sectores}), pero por Telegram solo se pudo entregar a {n}.",
                { m: eran, n: llegaron, sectores });
      else if (d.hubo_aviso) que = llegaron === 1 ? t("Se avisó a 1 suscriptor aguas abajo, en {sectores}.", { sectores })
                                                  : t("Se avisó a {n} suscriptores aguas abajo, en {sectores}.", { n: llegaron, sectores });
      else if (color) que = t("No se repitió el aviso a los vecinos.");
      else que = foto?.tipo === "nada" ? t("En la foto no se ve un huaico ni una inundación, así que no se avisó a nadie.")
                                       : t("No se avisó a otros vecinos.");
    }
    // Qué pasó, paso a paso: la foto, el cauce, el aviso y qué se guardó
    const aceptado = d.estado === "aceptado";
    const TIPO = { huaico: t("Huaico"), "inundación": t("Inundación"), nada: t("Ni huaico ni inundación") };
    const GRAVEDAD = { baja: t("gravedad baja"), media: t("gravedad media"), alta: t("gravedad alta") };
    const traza = [];
    if (d.estado === "error") traza.push([false, t("La IA no pudo revisar la foto.")]);
    else if (d.motivo === "fuera del distrito") traza.push([false, t("La foto no se revisó: el punto está fuera del distrito.")]);
    else if (foto) traza.push([true, t("La IA revisó la foto."), esc([TIPO[foto.tipo] || foto.tipo, GRAVEDAD[foto.gravedad]].filter(Boolean).join(", "))
                                                                + (foto.descripcion ? `<q lang="es">${esc(foto.descripcion)}</q>` : "")]);
    const hayAlgo = aceptado && foto && foto.tipo !== "nada";      // la IA vio un huaico o una inundación
    if (hayAlgo) traza.push(d.quebrada ? [true, t("Se ubicó el cauce más cercano."), esc(d.quebrada)]
                                       : [false, t("No hay un cauce confirmado cerca de ese punto.")]);
    const porQue = hayAlgo && d.motivo ? esc(mayuscula(VIGIA.deServidor(d.motivo))) : "";
    traza.push(aceptado && d.hubo_aviso && llegaron > 0 ? [true, t("Se avisó a los vecinos aguas abajo."), porQue]
             : aceptado && color && !d.hubo_aviso ? [false, t("No se repitió el aviso a los vecinos."), porQue]
             : [false, t("No se avisó a nadie."), d.quebrada ? porQue : ""]);
    traza.push([true, d.foto_guardada ? t("La foto se guardó en privado para que los vecinos la vean en Comunidad. Se borra a los 7 días.")
                                      : t("La foto no se guardó.")]);
    $("rep-resultado").innerHTML = `
      ${d.repeticion ? cartelDeSimulacion(d.fecha_simulada) : ""}
      <div class="rep-nivel"${color ? ` style="--c:${color}"` : ""}>
        <span class="rotulo">${t("Resultado")}</span>
        <h3 id="rep-resultado-titulo" tabindex="-1">${titulo}</h3>
        <p>${que}</p>
      </div>
      <div class="rep-que-paso"><span class="rotulo">${t("Qué pasó con tu reporte")}</span>
        <ol class="rep-traza">${traza.map(filaDeTraza).join("")}</ol></div>
      ${hayAlgo ? `<p class="nota">${t("Tu reporte quedó en el mapa como «no verificado»: ninguna autoridad lo ha confirmado.")}</p>` : ""}
      <div class="aviso-caja">${t("Si estás cerca del cauce, aléjate hacia una zona alta.")}${telefonos()}</div>
      <p class="nota">${esc(VIGIA.deServidor(d.aviso_legal || ""))}</p>`;
    ponerOir(false);
    $("rep-pie").innerHTML = `<button type="button" class="boton secundario" data-accion="otro">${t("Enviar otro")}</button>
      ${hayAlgo ? `<button type="button" class="boton" data-accion="ver-mapa">${t("Ver en el mapa")}</button>`
                : `<button type="button" class="boton" data-accion="cerrar">${t("Cerrar")}</button>`}`;
  }
  // El final de la práctica: no pasó nada; se cuenta qué pasa con un reporte de verdad
  function pintarFinDePractica() {
    const pasos = [t("La IA revisa la foto. Tarda unos 10 segundos."),
      t("Si ve un huaico o una inundación junto a un cauce, VIGÍA avisa a los vecinos suscritos."),
      t("El aviso solo va aguas abajo de la misma quebrada."),
      t("Una foto reenviada o una captura de pantalla no avisa a nadie."),
      t("Si la IA no responde, tampoco se avisa a nadie."),
      // Si esta instalación guarda las fotos, se dice (lo sabe la página desde que cargó: aquí no se pide nada)
      typeof telegram !== "undefined" && telegram.fotos_comunidad
        ? t("Si el reporte se acepta, la foto se guarda 7 días en privado. Queda en Comunidad como «sin verificar».")
        : t("La foto no se guarda. El reporte queda en el mapa como «no verificado».")];
    $("rep-resultado").innerHTML = `
      <div class="rep-nivel">
        <span class="rotulo">${t("Resultado")}</span>
        <h3 id="rep-resultado-titulo" tabindex="-1">${t("Práctica terminada")}</h3>
        <p>${t("No se envió nada. La imagen y el lugar eran de ejemplo.")}</p>
      </div>
      <div class="rep-que-paso"><span class="rotulo">${t("Qué pasa con un reporte de verdad")}</span>
        <ol class="rep-traza">${pasos.map((frase, i) => filaDeTraza(["numero", frase], i)).join("")}</ol></div>
      <div class="aviso-caja">${t("<b>Si estás en peligro, no te quedes a tomar fotos.</b> Aléjate del cauce hacia una zona alta y llama:")}${telefonos()}</div>`;
    ponerOir(true);
    $("rep-pie").innerHTML = `<button type="button" class="boton secundario" data-accion="repetir">${t("Repetir la práctica")}</button>
      <button type="button" class="boton" data-accion="cerrar">${t("Listo")}</button>`;
  }
  async function verEnMapa() {
    const d = e.resultado, p = e.enviado;
    dialogo.close();                                       // al cerrarse se limpia el formulario
    irA("mapa");
    if (esCelular()) abrirPanel(null);
    if (typeof cargarAvisos === "function") await cargarAvisos().catch(() => null);
    mapa.easeTo({ center: [p.lon, p.lat], zoom: Math.max(mapa.getZoom(), 14.5), padding: margen(),
                  duration: VIGIA.pocoMovimiento() ? 0 : 800 });
    if (typeof verReporte === "function") verReporte(d.reporte_id);   // dibuja el recorrido aguas abajo
  }

  // ----- El diálogo -----
  const cartelDeSimulacion = fecha => `<p class="rep-sim"><b>${t("SIMULACIÓN · {fecha}: ejercicio", { fecha: esc(VIGIA.fechaCorta(String(fecha))) })}</b>
    ${t("No está pasando ahora. El aviso solo llega a quienes siguen esta misma simulación.")}</p>`;
  function ver(vista) {                  // "cargando" | "problema" | "form" | "espera" | "resultado"
    for (const v of ["cargando", "problema", "form", "espera", "resultado"]) $("rep-" + v).hidden = v !== vista;
    $("rep-cerrar").hidden = vista === "espera";
    $("rep-practica").hidden = !e.practica;
    const pie = $("rep-pie");
    pie.hidden = vista === "espera";
    if (vista === "form") pintarPie();
    else if (vista === "cargando" || vista === "problema")
      pie.innerHTML = `<button type="button" class="boton secundario" data-accion="cerrar">${t("Cerrar")}</button>`;
    if (vista === "espera") $("rep-espera").innerHTML = `
      <div class="rep-revisando"><img src="${e.vista}" alt=""></div>
      <strong>${e.practica ? t("La IA revisaría la foto aquí") : t("La IA está revisando la foto…")}</strong>
      <p>${e.practica ? t("En un reporte de verdad tarda unos 10 segundos. Ahora no se envía nada.")
                      : t("Puede tardar unos 10 segundos. No cierres esta ventana.")}</p>`;
    $("rep-cuerpo").scrollTop = 0;
  }
  function limpiar() {                   // deja el formulario como nuevo (la sesión se conserva)
    ponerFoto(null);
    e.punto = e.enviado = e.resultado = null;
    e.paso = 1;
  }
  function pintarFormulario() {
    const dia = e.practica ? "" : fechaDeSimulacion(), sim = $("rep-sim");
    sim.hidden = !dia;
    sim.innerHTML = dia ? cartelDeSimulacion(dia) : "";
    pintarTextos();
    pintarFoto();
    pintarLugar();
    quitarError();
    decir("");
    ver("form");
    pintarPaso({ foco: false });
    if (!e.practica) cargarGoogle().catch(() => null);     // así el botón de Google ya está cuando se llega al paso 3
  }
  async function preparar() {            // pregunta al servidor si se puede reportar desde la web y pinta lo que toque
    if (e.practica) return pintarFormulario();             // la práctica no le pide nada al servidor
    if (e.config === undefined || e.config === null) {
      ver("cargando");
      e.config = await fetch("/api/config").then(r => r.ok ? r.json() : null).catch(() => null);
      if (e.practica) return;                              // mientras cargaba se abrió la práctica
    }
    if (e.config?.google_client_id || window.CUENTA?.activa?.()) return pintarFormulario();   // con Google o con la cuenta de VIGÍA
    const enlace = e.config?.telegram_enlace;
    $("rep-problema").innerHTML = !e.config
      ? `<p>${t("No se pudo conectar con VIGÍA. Revisa tu internet.")}</p>
         <div><button type="button" class="boton secundario" data-accion="config">${t("Reintentar")}</button></div>
         <div class="aviso-caja">${t("Si hay peligro, llama:")}${telefonos()}</div>`
      : `<p>${t("En esta instalación no está activado el inicio de sesión con Google, así que todavía no se puede reportar desde la web.")}</p>
         ${enlace ? `<p>${t("Puedes reportar por Telegram: envíale al bot una foto tomada por ti y después tu ubicación.")}</p>
                     <div><a class="boton" href="${esc(enlace)}" target="_blank" rel="noopener">${icono(AVION)}${t("Abrir Telegram")}</a></div>` : ""}
         <div class="aviso-caja">${t("<b>Si estás en peligro, no te quedes a tomar fotos.</b> Aléjate del cauce hacia una zona alta y llama:")}${telefonos()}</div>`;
    ver("problema");
  }
  const enfocarSeguir = () => ($("rep-seguir") || $("rep-paso-" + PASOS[e.paso - 1]).querySelector("h3")).focus();
  const ACCIONES = {
    cerrar: () => dialogo.close(),
    config: () => { e.config = undefined; preparar(); },
    seguir: () => irAlPaso(e.paso + 1),
    atras: () => irAlPaso(e.paso - 1),
    // en estos dos el botón que se tocó desaparece: el foco pasa al título del paso
    google: () => { pintarSesion(); $("rep-paso-enviar").querySelector("h3").focus(); },
    cuenta: () => window.CUENTA?.entrar({ volver: location.hash }),
    salir: () => { cerrarSesion(); pintarSesion(); decir(t("Sesión cerrada.")); $("rep-paso-enviar").querySelector("h3").focus(); },
    camara: () => pedirFoto(true),
    galeria: () => pedirFoto(false),
    gps: usarUbicacion,
    mapa: elegirEnMapa,
    // la práctica: la imagen y el lugar son de ejemplo; no se pide la cámara ni la ubicación
    "foto-ejemplo": () => { ponerFoto("ejemplo", EJEMPLO.imagen); pintarFoto(); decir(t("Imagen de ejemplo lista.")); enfocarSeguir(); },
    "lugar-ejemplo": () => { e.punto = { lat: EJEMPLO.lat, lon: EJEMPLO.lon, origen: "ejemplo" }; pintarLugar(); decir(t("Lugar de ejemplo marcado.")); enfocarSeguir(); },
    enviar,
    otro: () => { limpiar(); pintarFormulario(); $("rep-titulo").focus(); },
    repetir: () => { limpiar(); pintarFormulario(); $("rep-titulo").focus(); },
    "ver-mapa": verEnMapa,
  };
  function crear() {
    if (dialogo) return;
    dialogo = document.createElement("dialog");
    dialogo.id = "reportar";
    dialogo.className = "dialogo";
    dialogo.setAttribute("aria-labelledby", "rep-titulo");
    // Los textos de cada paso los pone pintarTextos(): cambian entre el reporte de verdad y la práctica
    const paso = (id, caja) => `
      <section class="rep-paso" id="rep-paso-${id}" hidden>
        <h3 tabindex="-1"></h3>
        ${caja}
        <p class="nota rep-paso-nota"></p>
      </section>`;
    dialogo.innerHTML = `
      <div class="dialogo-cabeza">
        <h2 id="rep-titulo" tabindex="-1">${t("Reportar con foto")}</h2>
        <button type="button" class="dialogo-cerrar" id="rep-cerrar" data-accion="cerrar" aria-label="${t("Cerrar")}">${icono(EQUIS)}</button>
      </div>
      <div class="dialogo-cuerpo" id="rep-cuerpo">
        <p class="rep-practica" id="rep-practica" hidden>${icono(BIRRETE)}${t("Práctica · no se envía nada")}</p>
        <div id="rep-cargando" hidden><p class="nota">${t("Cargando…")}</p></div>
        <div id="rep-problema" hidden></div>
        <div id="rep-form" hidden>
          <div id="rep-sim" hidden></div>
          <div class="rep-avance" id="rep-avance"></div>
          <div class="aviso-caja rep-peligro" id="rep-peligro">${t("<b>Si estás en peligro, no te quedes a tomar fotos.</b> Aléjate del cauce hacia una zona alta y llama:")}${telefonos()}</div>
          ${paso("foto", `<p class="rep-ayuda"></p><div class="rep-caja" id="rep-foto"></div>`)}
          ${paso("lugar", `<p class="rep-ayuda"></p><div class="rep-caja" id="rep-lugar"></div>`)}
          ${paso("enviar", `<div class="rep-resumen" id="rep-resumen"></div><p class="rep-ayuda"></p><div class="rep-caja rep-sesion" id="rep-sesion"></div>`)}
          <div class="aviso-caja" id="rep-error" role="alert" hidden></div>
          <div class="aviso-caja rep-peligro" id="rep-llamar" hidden>${t("Si hay peligro, llama:")}${telefonos()}</div>
        </div>
        <div id="rep-espera" class="rep-espera" hidden></div>
        <div id="rep-resultado" hidden></div>
        <p class="rep-sr" id="rep-estado" role="status"></p>
        <input type="file" id="rep-archivo" accept="image/*" hidden>
      </div>
      <div class="dialogo-pie" id="rep-pie"></div>`;
    document.body.appendChild(dialogo);

    dialogo.addEventListener("click", clic => {
      const accion = clic.target.closest("[data-accion]")?.dataset.accion;
      if (accion && !e.ocupado) ACCIONES[accion]?.();
    });
    dialogo.addEventListener("cancel", tecla => { if (e.ocupado) tecla.preventDefault(); });   // Esc no corta un envío
    // Esc cierra solo este diálogo: que la página no cierre además el chat o la ficha que quedaron detrás
    document.addEventListener("keydown", tecla => { if (tecla.key === "Escape" && dialogo.open) tecla.stopPropagation(); }, true);
    dialogo.addEventListener("close", () => {
      VIGIA.callar();
      if (e.eligiendo || dialogo.open) return;             // se cerró un momento para marcar el lugar, o ya se volvió a abrir
      if (e.resultado || e.practica) limpiar();            // de la práctica no queda nada
      e.practica = false;
      e.alTerminar = null;
    });
    $("rep-archivo").addEventListener("change", cambio => {
      alElegirFoto(cambio.target.files[0]);
      cambio.target.value = "";                            // para poder elegir otra vez la misma foto
    });

    barra = document.createElement("div");
    barra.id = "rep-elegir";
    barra.hidden = true;
    barra.tabIndex = -1;
    barra.setAttribute("role", "region");
    barra.setAttribute("aria-label", t("Marcar el lugar del reporte"));
    barra.innerHTML = `<div class="rep-donde" id="rep-elegir-donde" aria-live="polite"></div>
      <div class="rep-acciones">
        <button type="button" class="enlace" id="rep-elegir-centro">${t("Usar el centro del mapa")}</button>
        <button type="button" class="boton secundario" id="rep-elegir-cancelar">${t("Cancelar")}</button>
        <button type="button" class="boton" id="rep-elegir-listo" disabled>${t("Confirmar lugar")}</button>
      </div>`;
    ($("escena") || document.body).appendChild(barra);
    $("rep-elegir-centro").onclick = () => { ponerMarcador(mapa.getCenter()); e.marcador.getElement().focus(); };
    $("rep-elegir-cancelar").onclick = () => terminarDeElegir(false);
    $("rep-elegir-listo").onclick = () => terminarDeElegir(true);
  }

  // Abre el reporte guiado. punto = { lat, lon } (opcional): sale con ese lugar ya marcado, por ejemplo desde un
  // globo del mapa. Con practica: true es la práctica: los mismos tres pasos con una imagen y un lugar de ejemplo,
  // sin pedirle nada al servidor; alTerminar se llama una vez, al llegar a la pantalla final.
  function abrir(punto, { practica = false, alTerminar = null } = {}) {
    crear();
    if (e.ocupado) return;
    if (e.eligiendo) {                                     // estaba marcando el lugar: vuelve al diálogo
      terminarDeElegir(false);
      if (!practica) return;
    }
    // La práctica empieza siempre de cero y no deja nada; también se limpia el resultado anterior (el aviso de "close" llega tarde)
    if (practica || e.practica || (!dialogo.open && e.resultado)) limpiar();
    e.practica = practica;
    e.alTerminar = practica && typeof alTerminar === "function" ? alTerminar : null;
    if (!practica && punto && Number.isFinite(+punto.lat) && Number.isFinite(+punto.lon)) e.punto = { lat: +punto.lat, lon: +punto.lon, origen: "mapa" };
    if (!practica) e.paso = !e.foto ? 1 : !e.punto ? 2 : 3;   // si quedó un reporte a medias, sigue donde iba
    $("rep-titulo").textContent = practica ? t("Práctica de reporte") : t("Reportar con foto");
    if (!dialogo.open) dialogo.showModal();
    $("rep-titulo").focus();
    preparar();
  }
  window.abrirReporte = punto => abrir(punto);
  // Lo que usan otros archivos: abrir el reporte y la práctica (paso 5 de "Prepárate", web/prepara.js)
  window.REPORTAR = {
    sesion: () => sesion()?.token || null,     // el token de Google de esta pestaña, si hay: Comunidad confirma con él
    abrir: punto => abrir(punto),
    practicar: ({ alTerminar } = {}) => abrir(null, { practica: true, alTerminar }),
  };
  if (boton) boton.addEventListener("click", () => abrir());
})();
