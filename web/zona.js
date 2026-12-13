/* VIGÍA · "Mi zona": la pantalla con la que se entra. De arriba abajo: la zona elegida, el nivel de hoy
   (semáforo de cuatro niveles), el porqué en tres líneas, la cadena índice → nivel → acciones, qué hacer ahora,
   las próximas 48 horas, el espacio abierto más cercano, los avisos por Telegram, los reportes de vecinos y
   los teléfonos de emergencia.

   Todo sale de GET /api/mi_zona (app/herramientas.py, mi_zona): no usa Gemini, así que responde siempre.
   Se carga DESPUÉS del script de index.html, de inicio.js y de reportar.js, y usa lo suyo: irA, fechaSim, esc, ds,
   mm, mayuscula, fechaHora, fechaCorta, colorNivel, colorRiesgo, botonOir, pieDeRespuesta, abrirPanel, margen,
   alVolar, mapa, PALETA, avisar, distancia, pedirTelegram, telegram, ICONO_*.

   · La zona es el sector guardado en este navegador (localStorage "vigia_mi_sector", el mismo de la estrella de
     la ficha). Un enlace con ?sector=Nombre muestra ese sector sin cambiar el guardado.
   · El texto de "Qué hacer" es el oficial de gob.pe y se muestra tal cual, en español, en cualquier idioma.
   · Las casillas marcadas se guardan solo en este navegador ("vigia_hechas").
   · Las frases y las tarjetas (qué hacer, 48 horas, espacio abierto) las usa también el copiloto
     (web/copiloto.js) para sus respuestas: por eso se publican al final en window.ZONA.
   · La tarjeta "Tu preparación: 2 de 5" la pinta web/prepara.js dentro de #zona-preparacion, cada vez que
     esta pantalla avisa que se pintó (evento "vigia:zona-pintada"). */
(() => {
  const caja = document.getElementById("zona");
  const svg = (trazos, caja24 = "0 0 24 24") => `<svg viewBox="${caja24}" aria-hidden="true">${trazos}</svg>`;
  const ICONO = {
    pin: svg(`<path d="M12 21s6.5-5.7 6.5-11a6.5 6.5 0 0 0-13 0c0 5.3 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.4"/>`),
    bien: svg(`<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.3 2.5 2.5 4.9-5.3"/>`),
    ojo: svg(`<path d="M12 4.5 21 19.5H3z"/><path d="M12 10v4.6M12 17.1v.4"/>`),
    terreno: svg(`<path d="M3 19 9.5 7.5l3.8 6.3 2.4-3.3L21 19z"/>`),
    lluvia: svg(`<path d="M7.2 15.5a4 4 0 0 1 .5-7.97 5.2 5.2 0 0 1 9.9 1.5A3.3 3.3 0 0 1 17 15.5"/><path d="m9 18-.9 2.2M13 18l-.9 2.2M17 18l-.9 2.2"/>`),
    aviso: svg(`<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2h-14z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>`),
    flecha: svg(`<path d="m9 6 6 6-6 6"/>`),
    espacio: svg(`<path d="M12 21v-5.5"/><path d="M8.2 15.5a4.6 4.6 0 0 1-1-8.3 5 5 0 0 1 9.6 0 4.6 4.6 0 0 1-1 8.3z"/>`),
    lupa: svg(`<circle cx="11" cy="11" r="6"/><path d="m20 20-4.6-4.6"/>`),
    gps: svg(`<circle cx="12" cy="12" r="3.4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>`),
    mapa: svg(`<path d="M4 6.5 9.5 4l5 2.5L20 4v13.5L14.5 20l-5-2.5L4 20z"/><path d="M9.5 4v13.5M14.5 6.5V20"/>`),
    cerrar: svg(`<path d="M6 6l12 12M18 6 6 18"/>`),
  };
  const HUESOS = `<div class="hueso"></div><div class="hueso"></div><div class="hueso"></div>`;
  const MINUTOS_PARA_REFRESCAR = 2;

  let sectores = [];        // /api/sectores: [{id, nombre, riesgo (0 a 100), nivel, peligro_principal…}]
  let zona = null;          // {id, nombre}: el sector que se está viendo (puede no ser el guardado: enlace compartido)
  let datos = null;         // la última respuesta de /api/mi_zona
  let notaDeZona = "";      // "«Quirio» está en el sector La Esperanza."
  let porGuardar = false;   // el sector se guarda como "mi zona" cuando el servidor confirma que existe
  let turno = 0;            // para descartar respuestas que llegan tarde
  let cargado = 0;          // cuándo llegó la última respuesta
  let modelo = null;        // /api/modelo/resumen, para "¿De dónde sale esto?"
  let huella = "";          // lo que hay pintado, para no repintar si un refresco trae lo mismo
  // Los datos sin las horas que cambian solas (la de la consulta y los "hace X minutos" de los reportes)
  const huellaDe = d => JSON.stringify([fechaSim, VIGIA.leer("vigia_mi_sector")?.id, { ...d, generado: "",
    reportes: { ...d.reportes, hora_dato: "", el_mas_reciente_hace_minutos: Math.round((d.reportes.el_mas_reciente_hace_minutos || 0) / 10),
                reportes: d.reportes.reportes.map(r => ({ ...r, hace_minutos: Math.round(r.hace_minutos / 10) })) } }]);

  const guardada = () => VIGIA.leer("vigia_mi_sector");
  let avisando = false;     // el aviso "vigia:zona" lo está dando este archivo: no hace falta atenderlo aquí
  function guardarZona() {
    VIGIA.guardar("vigia_mi_sector", zona);
    avisando = true;
    document.dispatchEvent(new Event("vigia:zona"));       // web/inicio.js actualiza la estrella de la ficha y los ajustes
    avisando = false;
  }
  // Al elegir una zona a mano, el ?sector=… con el que se pudo haber llegado ya no vale
  function quitarSectorDelEnlace() {
    const enlace = new URL(location.href);
    if (!enlace.searchParams.has("sector")) return;
    enlace.searchParams.delete("sector");
    history.replaceState(null, "", enlace);
  }
  const sinEtiquetas = html => String(html).replace(/<[^>]+>/g, "");
  const riesgoDe = s => s.riesgo == null ? t("riesgo pendiente")
    : s.peligro_principal && s.nivel !== "bajo" ? t("riesgo {nivel} de {peligro}", { nivel: t(s.nivel), peligro: t(s.peligro_principal) })
    : t("riesgo {nivel}", { nivel: t(s.nivel) });
  // Una hora cualquiera (con su zona) pasada a la hora de Lima, por partes: {weekday: "lun", day: "14", month: "dic", hour: "19", minute: "00"}
  const FORMATO_LIMA = new Intl.DateTimeFormat(VIGIA.idioma === "es" ? "es-PE" : "en-GB",
    { timeZone: "America/Lima", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const partesEnLima = iso => {
    const f = new Date(iso), partes = {};
    if (isNaN(f)) return null;
    FORMATO_LIMA.formatToParts(f).forEach(x => partes[x.type] = x.value.replace(".", ""));
    return partes;
  };
  // "lun 14 dic, 19:00"
  const enLima = iso => { const p = partesEnLima(iso); return p ? `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute}` : ""; };
  // "hace 12 min" / "hace 3 h"
  const hace = minutos => minutos < 90 ? t("hace {n} min", { n: Math.max(1, Math.round(minutos)) }) : t("hace {n} h", { n: Math.round(minutos / 60) });
  const pedirSectores = fetch("/api/sectores").then(r => r.json()).then(lista => { sectores = lista; }).catch(() => {});

  // ----- Buscador de sectores: va en la bienvenida (sin zona elegida) y en la ventana "Cambiar de zona" -----
  function buscador(alElegir, { listaCompleta = false } = {}) {
    const div = document.createElement("div");
    div.className = "zona-buscador";
    div.innerHTML = `<form class="buscar" role="search">${ICONO.lupa}
        <input type="search" placeholder="Pedregal, Quirio, Carapongo…" autocomplete="off" aria-label="${t("Tu barrio o sector")}">
        <button type="submit" class="boton">${t("Ver")}</button></form>
      <ul class="opciones" hidden></ul>
      <button type="button" class="zona-gps">${ICONO.gps}<span>${t("Usar mi ubicación")}</span></button>
      <p class="nota" role="status"></p>`;
    const campo = div.querySelector("input"), lista = div.querySelector(".opciones"), nota = div.querySelector(".nota");
    const pintarOpciones = () => {
      const buscado = sinTildes(campo.value.trim());
      const hallados = (buscado ? sectores.filter(s => sinTildes(s.nombre).includes(buscado))
          .sort((a, b) => sinTildes(a.nombre).indexOf(buscado) - sinTildes(b.nombre).indexOf(buscado) || a.nombre.localeCompare(b.nombre))
        : listaCompleta ? sectores : []).slice(0, buscado ? 6 : 99);
      lista.hidden = !hallados.length;
      lista.innerHTML = "";
      for (const s of hallados) {
        const li = document.createElement("li");
        li.innerHTML = `<button type="button" style="--c:${colorRiesgo(s.riesgo == null ? null : s.riesgo / 100)}"><span>${esc(s.nombre)}</span><small>${esc(mayuscula(riesgoDe(s)))}</small></button>`;
        li.firstElementChild.onclick = () => alElegir(s.id);
        lista.appendChild(li);
      }
      return hallados;
    };
    campo.oninput = () => { nota.textContent = ""; pintarOpciones(); };
    div.querySelector("form").onsubmit = async e => {
      e.preventDefault();
      const texto = campo.value.trim();
      if (!texto) { campo.focus(); return; }
      const hallados = pintarOpciones();
      const sector = hallados.find(s => sinTildes(s.nombre) === sinTildes(texto)) || (hallados.length === 1 ? hallados[0] : null);
      if (sector) return alElegir(sector.id);
      if (hallados.length) { nota.textContent = t("Hay varios sectores con ese nombre: elige el tuyo de la lista."); return; }
      // No es el nombre de un sector: el servidor conoce además quebradas y lugares registrados (por ejemplo, "Quirio")
      nota.textContent = t("Buscando…");
      const r = await fetch(`/api/riesgo?ubicacion=${encodeURIComponent(texto)}`).then(x => x.json()).catch(() => null);
      if (r?.encontrado && r.id) return alElegir(r.id, t("«{texto}» está en el sector {sector}.", { texto, sector: r.sector }));
      nota.textContent = r ? ds(r.mensaje) || t("No encontramos ese lugar. Prueba con el nombre de tu barrio.")
                           : t("No se pudo buscar. Revisa la conexión y vuelve a intentarlo.");
    };
    div.querySelector(".zona-gps").onclick = () => {
      if (!navigator.geolocation) { nota.textContent = t("Este navegador no puede dar tu ubicación. Escribe el nombre de tu barrio."); return; }
      nota.textContent = t("Buscando tu ubicación…");
      navigator.geolocation.getCurrentPosition(async lugar => {
        const r = await fetch(`/api/riesgo?ubicacion=${lugar.coords.latitude.toFixed(5)},${lugar.coords.longitude.toFixed(5)}`).then(x => x.json()).catch(() => null);
        if (r?.encontrado && r.id)
          alElegir(r.id, t("Según tu ubicación estás en el sector {sector}. Tu ubicación se usó solo para encontrarlo: no se guarda.", { sector: r.sector }));
        else nota.textContent = r ? t("Tu ubicación está fuera de Lurigancho-Chosica. Escribe el nombre de un barrio del distrito para ver sus datos.")
                                  : t("No se pudo buscar. Revisa la conexión y vuelve a intentarlo.");
      }, error => {
        nota.textContent = error.code === 1 ? t("No diste permiso para usar tu ubicación. Escribe el nombre de tu barrio.")
                                            : t("No se pudo obtener tu ubicación. Escribe el nombre de tu barrio.");
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
    };
    pedirSectores.then(() => { if (listaCompleta) pintarOpciones(); });
    return div;
  }

  // ----- Ventanas: "Cambiar de zona" y "¿De dónde sale esto?" -----
  function ventana(id, titulo) {
    let d = document.getElementById(id);
    if (!d) {
      d = document.createElement("dialog");
      d.id = id;
      d.className = "dialogo";
      d.setAttribute("aria-labelledby", id + "-titulo");
      d.innerHTML = `<header class="dialogo-cabeza"><h2 id="${id}-titulo"></h2>
          <button type="button" class="dialogo-cerrar" aria-label="${t("Cerrar")}">${ICONO.cerrar}</button></header>
        <div class="dialogo-cuerpo"></div>`;
      d.querySelector(".dialogo-cerrar").onclick = () => d.close();
      d.addEventListener("click", e => { if (e.target === d) d.close(); });      // clic fuera del cuadro
      document.body.appendChild(d);
    }
    d.querySelector("h2").textContent = titulo;
    const cuerpo = d.querySelector(".dialogo-cuerpo");
    cuerpo.innerHTML = "";
    return [d, cuerpo];
  }

  function cambiarDeZona() {
    const [d, cuerpo] = ventana("zona-cambiar", t("¿Dónde vives?"));
    cuerpo.innerHTML = `<p class="nota">${t("Elige tu barrio o sector de Lurigancho-Chosica. Se guarda solo en este navegador.")}</p>`;
    cuerpo.appendChild(buscador((id, nota) => { d.close(); quitarSectorDelEnlace(); elegir(id, { nota }); }, { listaCompleta: true }));
    d.showModal();
  }

  // La cadena, explicada en sencillo: qué mira el modelo, qué decide el nivel de hoy y de dónde salen las acciones
  async function verDeDondeSale() {
    const d = datos;
    if (!d) return;
    const [ventanita, cuerpo] = ventana("zona-origen", t("¿De dónde sale esto?"));
    const c = d.cadena, sim = !!d.repeticion;
    const peligros = c.peligro === "inundación" ? t("inundaciones") : t("huaicos");
    const desde = sim ? t("nivel naranja") : ds(c.aviso_cuenta_desde);
    const porRiesgo = Object.entries(c.nivel_por_riesgo || {}).map(([riesgo, nivel]) =>
      `<li>${t("riesgo {nivel}", { nivel: t(riesgo) })} → <b style="color:${colorNivel(nivel)}">${esc(ds(nivel))}</b></li>`).join("");
    const pintarCuerpo = () => {
      const g = modelo?.donde_vive_gente;
      cuerpo.innerHTML = `<ol class="origen">
        <li><h3>${t("El modelo mira el terreno")}</h3>
          <p>${t("Un modelo entrenado en Amazon SageMaker aprendió de los lugares donde el INGEMMET registró huaicos e inundaciones, y de lugares sin registro. Mira la altura, cuánta agua baja de los cerros, la pendiente y qué tan cerca está el cauce.")}</p>
          <p>${t("Con eso le pone a cada sector un índice de 0 a 100. No es una probabilidad: compara los sectores del distrito entre sí.")}</p>
          ${g ? `<p>${t("Cuánto acierta: puesto a prueba en zonas que no vio al aprender, de cada 100 lugares con huaico registrado marca {n}.", { n: Math.round(g.pct_huaicos_ingemmet_marcados) })}</p>` : ""}
          <p class="resultado" style="--c:${colorRiesgo(c.indice / 100)}">${esc(d.sector.nombre)}: <b class="dato">${t("índice {n} de 100", { n: c.indice })}</b>
            · ${esc(t("riesgo {nivel} de {peligro}", { nivel: t(c.nivel_de_riesgo), peligro: t(c.peligro) }))}</p></li>
        <li><h3>${sim ? t("El día decide el nivel") : t("El día de hoy decide el nivel")}</h3>
          <p>${t("El terreno no cambia de un día a otro; lo que cambia es la lluvia. El nivel sube si el SENAMHI tiene un aviso que cuente (desde el {desde}) o si se esperan {mm} mm o más de lluvia en 48 horas en el distrito.",
                { desde: esc(desde), mm: mm(c.lluvia_cuenta_desde_mm) })}</p>
          <p>${t("Sin ninguno de los dos, el nivel es «normal». Con alguno, depende del terreno:")}</p>
          <ul>${porRiesgo}</ul>
          <p class="resultado" style="--c:${colorNivel(d.nivel_alerta)}">${sim ? esc(fechaCorta(d.fecha_simulada)) : t("Hoy")}: ${esc(motivoDe(d))} → <b>${esc(ds(d.nivel_alerta))}</b></p>
          <p class="nota" style="margin-top:8px">${t("Los dos umbrales los eligió el equipo: todavía no están calibrados con eventos pasados.")}</p></li>
        <li><h3>${t("El nivel elige las recomendaciones")}</h3>
          <p>${t("Para cada nivel se muestran las recomendaciones oficiales que le corresponden, copiadas de gob.pe. VIGÍA no escribe consejos propios ni emite alarmas.")}</p>
          <p class="resultado">${c.acciones === 1 ? t("1 acción para {peligro}", { peligro: peligros }) : t("{n} acciones para {peligro}", { n: c.acciones, peligro: peligros })}</p></li>
      </ol>
      <p class="nota"><a href="/como-funciona">${t("Cómo se hizo, con qué datos y cuáles son sus límites")}</a></p>`;
    };
    pintarCuerpo();
    ventanita.showModal();
    if (!modelo) {
      modelo = await fetch("/api/modelo/resumen").then(r => r.ok ? r.json() : null).catch(() => null);
      if (modelo && ventanita.open && datos === d) pintarCuerpo();
    }
  }

  // ----- Elegir zona y pedir sus datos -----
  function elegir(id, { guardar = true, nota = "" } = {}) {
    const s = sectores.find(x => x.id === id || x.nombre === id);
    zona = { id: s ? s.id : id, nombre: s ? s.nombre : id };
    datos = null;
    notaDeZona = nota;
    porGuardar = guardar;
    document.getElementById("vista-zona").scrollTop = 0;
    cargar({ esqueleto: true });
  }

  async function cargar({ esqueleto = false } = {}) {
    if (!zona) return;
    const mio = ++turno, dia = fechaSim;
    if (esqueleto) caja.innerHTML = HUESOS;
    const d = await fetch(`/api/mi_zona?sector_id=${encodeURIComponent(zona.id)}${dia ? "&fecha=" + dia : ""}`)
      .then(r => r.ok ? r.json() : null).catch(() => null);
    if (mio !== turno) return;                               // se eligió otra zona u otro día mientras cargaba
    if (!d) {                                                // sin respuesta: se dice, salvo que ya haya algo en pantalla
      if (!datos) pintarSinConexion();
      return;
    }
    if (!d.encontrado) { pintarVacio(ds(d.mensaje) || t("No encontramos ese lugar. Prueba con el nombre de tu barrio.")); return; }
    datos = d;
    cargado = Date.now();
    zona = { id: d.sector.id, nombre: d.sector.nombre };
    if (porGuardar || !guardada()) guardarZona();            // quien llega por un enlace y no tenía zona se queda con esa
    porGuardar = false;
    // Si nada cambió (un refresco de cada pocos minutos), solo se pone la hora nueva: no se cierra lo que estaba abierto
    const nueva = huellaDe(d);
    if (!esqueleto && nueva === huella && caja.querySelector(".semaforo-cuando")) {
      caja.querySelector(".semaforo-cuando").textContent = textoDeCuando(d);
      return;
    }
    huella = nueva;
    pintar();
  }

  function pintarSinConexion() {
    caja.innerHTML = `<div class="zona-vacia"><h2 class="titulo">${t("No se pudo consultar tu zona")}</h2>
      <p class="nota">${t("Revisa la conexión y vuelve a intentarlo.")} ${t("Si hay una emergencia llama al 115 (Defensa Civil), 116 (Bomberos) o 105 (Policía).")}</p>
      <p><button type="button" class="boton">${t("Volver a intentar")}</button></p></div>`;
    caja.querySelector("button").onclick = () => cargar({ esqueleto: true });
  }

  // Sin zona elegida: la bienvenida
  function pintarVacio(nota = "") {
    turno++;
    zona = datos = null;
    caja.innerHTML = `<div class="zona-vacia">
      <svg class="isotipo" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 12 16 26l10-14"/><circle cx="16" cy="6.5" r="2.9"/></svg>
      <h2 class="titulo">${t("¿Dónde vives?")}</h2>
      <p class="nota">${t("Elige tu barrio o sector de Lurigancho-Chosica y verás su nivel de alerta de hoy, por qué y qué hacer.")}</p>
      ${nota ? `<p class="aviso-caja">${esc(nota)}</p>` : ""}
      <div id="zona-buscar"></div>
      <div class="zona-pie">
        <p>${t("Tu zona se guarda solo en este navegador.")} <button type="button" class="enlace" id="zona-al-mapa">${t("Ver el mapa de todo el distrito")}</button></p>
        <p>${t("VIGÍA no reemplaza las alertas oficiales del SENAMHI, INDECI ni de la municipalidad.")}</p>
      </div></div>`;
    caja.querySelector("#zona-buscar").replaceWith(buscador((id, notaNueva) => { quitarSectorDelEnlace(); elegir(id, { nota: notaNueva }); }));
    caja.querySelector("#zona-al-mapa").onclick = () => irA("mapa");
  }

  // "Hoy · sáb 12 dic · 14:17" (la hora en que se consultaron los datos) o "Simulación · 13 mar 2023"
  function textoDeCuando(d) {
    if (d.repeticion) return t("Simulación · {fecha}", { fecha: fechaCorta(d.fecha_simulada) });
    const p = partesEnLima(d.generado);
    return t("Hoy") + (p ? ` · ${p.weekday} ${p.day} ${p.month} · ${p.hour}:${p.minute}` : "");
  }

  // Por qué el nivel de hoy es el que es, en pocas palabras (segundo paso de la cadena)
  function motivoDe(d) {
    const c = d.cadena;
    return d.datos_que_faltan.length && !c.hay_detonante ? t("faltan datos")
      : !c.hay_detonante ? t("sin aviso ni lluvia fuerte")
      : c.aviso === "sube la alerta" && c.lluvia === "sube la alerta" ? t("por aviso y por lluvia")
      : c.aviso === "sube la alerta" ? t("por aviso del SENAMHI") : t("por lluvia prevista");
  }

  // Las frases del semáforo: la principal, la de apoyo y las tres líneas del porqué. Se usan en pantalla y al leer en voz alta
  function frases(d) {
    const c = d.cadena, nivel = d.nivel_alerta, sim = !!d.repeticion, ll = d.lluvia, av = d.aviso;
    const peligros = c.peligro === "inundación" ? t("inundaciones") : t("huaicos");
    const faltan = d.datos_que_faltan.map(ds).join(", ");
    const titular = nivel === "normal"
        ? (faltan ? t("Faltan datos para saber el nivel de hoy.") : sim ? t("Ese día nada subía la alerta en esta zona.") : t("Hoy nada sube la alerta en tu zona."))
      : nivel === "atención" ? t("Hay aviso o lluvia fuerte prevista en el distrito. El terreno de esta zona es de los menos propensos.")
      : c.peligro === "inundación" ? t("En las próximas 48 horas puede haber una inundación en tu zona.")
      : t("En las próximas 48 horas puede bajar un huaico en tu zona.");
    const apoyo = nivel !== "normal" ? esc(ds(d.nota))
      : faltan ? t("Falta: {datos}. Sin esos datos, «normal» no es seguro.", { datos: esc(faltan) })
      : t("«Normal» no significa sin riesgo: queda el riesgo del terreno.");
    const pasado = !sim || !d.hubo_huaicos_en_el_distrito ? ""
      : d.hay_detonante ? t("Ese día hubo huaicos en el distrito.") : t("Ese día hubo huaicos en el distrito: VIGÍA no lo habría anticipado.");

    const indice = `<b>${t("índice {n} de 100", { n: c.indice })}</b>`;
    const terreno = (c.nivel_de_riesgo === "alto" ? t("Terreno muy propenso a {peligro}:", { peligro: peligros })
      : c.nivel_de_riesgo === "medio" ? t("Terreno medianamente propenso a {peligro}:", { peligro: peligros })
      : t("Terreno poco propenso a {peligro}:", { peligro: peligros })) + ` ${indice}.`;

    const lluvia = ll.estado === "sin dato" ? t("Todavía no hay pronóstico de lluvia.")
      : ll.estado === "sin actualizar" ? t("El pronóstico de lluvia está sin actualizar.")
      : t("Lluvia prevista: hasta {mm} mm en {horas} h en el distrito.", { mm: `<b>${mm(ll.mm_distrito_maximo)}</b>`, horas: ll.horas }) + " "
        + (ll.supera_umbral ? t("Pasa el umbral de {umbral} mm.", { umbral: mm(ll.umbral_mm) }) : t("No llega al umbral de {umbral} mm.", { umbral: mm(ll.umbral_mm) }));

    // El SENAMHI escribe "Nivel 3"; en la simulación el aviso (de lluvia) es un color
    const nivelAviso = av.nivel == null ? "" : sim ? t(String(av.nivel)) : ds(/nivel/i.test(String(av.nivel)) ? String(av.nivel) : "Nivel " + av.nivel);
    const noCuenta = " " + t("No sube la alerta: cuenta desde el {minimo}.", { minimo: sim ? t("nivel naranja") : esc(ds(c.aviso_cuenta_desde)) });
    const aviso = sim
        ? (av.nivel ? t("Aviso de lluvia del SENAMHI ese día: {color}.", { color: `<b>${esc(nivelAviso)}</b>` }) + (av.estado === "sube la alerta" ? "" : noCuenta)
                    : t("Ese día no había aviso de lluvia del SENAMHI."))
      : av.estado === "sin dato" ? t("Todavía no se ha consultado el aviso del SENAMHI.")
      : av.estado === "sin actualizar" ? t("El aviso del SENAMHI está sin actualizar: no se sabe si hoy hay aviso.")
      : av.estado === "sin aviso" ? t("Sin aviso de quebradas del SENAMHI para el distrito.")
          + (av.toca_el_borde_de_este_sector ? " " + t("Hay un aviso que toca el borde de este sector, sin llegar a contar para el distrito.") : "")
      : t("Aviso de quebradas del SENAMHI: {nivel}.", { nivel: `<b>${esc(nivelAviso)}</b>` })
          + (av.estado !== "sube la alerta" ? noCuenta : av.fin ? " " + t("Vigente hasta {fin}.", { fin: fechaHora(av.fin) }) : "");
    return { titular, apoyo, pasado, terreno, lluvia, aviso, nivelAviso, peligros, faltan };
  }

  // Lo que se lee en voz alta: lo principal de la pantalla, en el idioma de la página
  function paraOir(d, f) {
    const cuando = d.repeticion ? t("Alerta el {fecha}:", { fecha: fechaCorta(d.fecha_simulada) }) : t("Alerta hoy:");
    const partes = [`${d.sector.nombre}.`, `${cuando} ${ds(d.nivel_alerta)}.`, f.titular, f.terreno, f.lluvia, f.aviso, f.apoyo, f.pasado];
    // Las recomendaciones oficiales están en español: solo se leen con la página en español
    if (VIGIA.idioma === "es" && d.que_hacer.acciones?.length) partes.push(t("Qué hacer ahora") + ": " + d.que_hacer.acciones.join(" "));
    return partes.filter(Boolean).map(sinEtiquetas).join(" ");
  }

  // d: la respuesta de /api/mi_zona o una tarjeta "lista" del copiloto (las dos traen que_hacer)
  function tarjetaHacer(d, { id = "", rotulo = t("Qué hacer ahora") } = {}) {
    const q = d.que_hacer;
    if (!q.hay_dato) return "";
    const hechas = new Set(VIGIA.leer("vigia_hechas") || []);
    const resto = q.recomendaciones.map((r, i) => ({ momento: r.momento, pasos: i ? r.pasos : r.pasos.slice(q.acciones.length) })).filter(r => r.pasos.length);
    const cuantas = resto.reduce((suma, r) => suma + r.pasos.length, 0);
    return `<section class="tarjeta"${id ? ` id="${id}"` : ""}>
      <span class="rotulo"><span>${esc(rotulo)}</span><span>${t("texto oficial")}</span></span>
      ${d.si_ocurre ? `<p class="aviso-caja">${esc(ds(d.nota))}</p>` : ""}
      <p class="hacer-momento" lang="es">${esc(q.recomendaciones[0].momento)}</p>
      ${VIGIA.idioma === "es" ? "" : `<p class="nota">${t("Es el texto oficial de gob.pe, tal como se publicó (en español).")}</p>`}
      ${q.acciones.map(paso => `<label class="accion"><input type="checkbox"${hechas.has(paso) ? " checked" : ""}><span lang="es">${esc(paso)}</span></label>`).join("")}
      ${cuantas ? `<details><summary>${t("Ver las demás recomendaciones oficiales ({n})", { n: cuantas })}</summary>
        ${resto.map(r => `<h4 lang="es">${esc(r.momento)}</h4><ul lang="es">${r.pasos.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}</details>` : ""}
      <p class="nota">${t("Fuente:")} <a href="${esc(q.url)}" target="_blank" rel="noopener" lang="es">${esc(q.fuente)}</a> · ${esc(ds(q.hora_dato))}.
        ${t("Texto copiado de la fuente oficial, sin consejos propios.")}</p>
    </section>`;
  }

  function tarjeta48Horas(d, f) {
    const ll = d.lluvia, av = d.aviso, sim = !!d.repeticion;
    const hayLluvia = ll.hay_dato && !ll.desactualizado;
    const ancho = hayLluvia ? Math.min(100, ll.mm_distrito_maximo / (ll.umbral_mm * 2) * 100) : 0;
    const estadoAviso = { "sin dato": t("Sin dato"), "sin actualizar": t("Sin actualizar"), "sin aviso": t("Sin aviso") }[av.estado] || mayuscula(f.nivelAviso);
    const horaAviso = !av.hora_dato ? "" : sim ? ds(av.hora_dato) : t("consulta: {fecha}", { fecha: fechaHora(av.hora_dato) });
    return `<section class="tarjeta">
      <span class="rotulo"><span>${t("Próximas 48 horas")}</span>${ll.cubre_hasta_utc && hayLluvia ? `<span class="dato">${t("hasta el {fecha}", { fecha: esc(enLima(ll.cubre_hasta_utc)) })}</span>` : ""}</span>
      <div class="pares">
        <div class="par"${ll.estado === "sube la alerta" ? ' data-estado="on"' : ll.estado === "no sube la alerta" ? "" : ' data-estado="viejo"'}><small>${t("Lluvia máxima en el distrito")}</small>
          <b class="dato">${ll.hay_dato ? mm(ll.mm_distrito_maximo) + " mm" : t("Sin dato")}</b>
          <small>${!ll.hay_dato ? "" : ll.desactualizado ? t("pronóstico sin actualizar") : t("es la que decide el nivel")}</small></div>
        <div class="par"><small>${t("Lluvia en 48 h, en este sector")}</small>
          <b class="dato">${ll.hay_dato && ll.mm_sector != null ? mm(ll.mm_sector) + " mm" : "—"}</b>
          <small>${t("según el pronóstico")}</small></div>
        ${hayLluvia ? `<div class="par ancho"><div class="barra-lluvia${ll.supera_umbral ? " on" : ""}" style="--v:${ancho}%" aria-hidden="true"><i></i></div>
          <div class="barra-lluvia-pie" aria-hidden="true"><span>0</span><span>${t("umbral {mm}", { mm: mm(ll.umbral_mm) })} mm</span><span>${mm(ll.umbral_mm * 2)} mm</span></div></div>` : ""}
        <div class="par ancho"${av.estado === "sube la alerta" ? ' data-estado="on"' : /^sin (dato|actualizar)$/.test(av.estado) ? ' data-estado="viejo"' : ""}>
          <small>${sim ? t("Aviso de lluvia del SENAMHI") : t("Aviso de quebradas del SENAMHI")}</small>
          <b>${esc(estadoAviso)}</b><small>${esc(horaAviso)}</small></div>
      </div>
      <p class="nota">${esc(ds(ll.limites) || ds(ll.mensaje) || "")}</p>
    </section>`;
  }

  // d: la respuesta de /api/mi_zona o una tarjeta "espacio" del copiloto (las dos traen sector y espacio_abierto)
  function tarjetaEspacio(d, { conBoton = true } = {}) {
    const e = d.espacio_abierto;
    if (!e || !e.hay_dato) return "";
    const x = e.lugar, color = e.cumple_el_criterio ? PALETA.apto : PALETA.menosExpuesto;
    return `<section class="tarjeta">
      <span class="rotulo">${e.cumple_el_criterio ? t("Espacio abierto más cercano") : t("Espacio abierto menos expuesto")}</span>
      ${x ? `<div class="espacio" style="--c:${color}"><span class="espacio-icono">${ICONO.espacio}</span>
        <div><h3>${esc(mayuscula(ds(x.nombre)))}</h3>
          <p><span class="dato">${distancia(x.distancia_m)}</span> ${t("hacia el {rumbo}, desde el centro del sector", { rumbo: t(x.rumbo) })}</p>
          <p>${t("índice de riesgo alrededor: {n}/100", { n: x.indice_riesgo_alrededor })}</p></div></div>` : ""}
      ${e.cumple_el_criterio ? "" : `<p class="aviso-caja">${esc(ds(e.mensaje) || "")}${x ? " " + t("El que se muestra no cumple el criterio de riesgo bajo: solo es de los menos expuestos de la zona.") : ""}</p>`}
      ${x && conBoton ? `<p><button type="button" class="boton secundario ver-espacios">${ICONO.mapa}${t("Ver en el mapa")}</button></p>` : ""}
      <p class="nota">${esc(ds(e.advertencia) || "")}</p>
    </section>`;
  }

  // Lleva al mapa con el espacio abierto y los que le siguen marcados, junto al sector
  function verEspacios(d) {
    const e = d.espacio_abierto, puntos = [e.lugar, ...e.otros].map(x => ({ ...x, apto: e.cumple_el_criterio }));
    irA("mapa");
    mapa.getSource("chat-puntos")?.setData({ type: "FeatureCollection", features: puntos.map(x => (
      { type: "Feature", properties: x, geometry: { type: "Point", coordinates: [x.lon, x.lat] } })) });
    if (esCelular()) abrirPanel(null);
    document.querySelectorAll(".maplibregl-popup").forEach(g => g.remove());
    const limites = new maplibregl.LngLatBounds();
    puntos.forEach(x => limites.extend([x.lon, x.lat]));
    const f2 = typeof sectorDe === "function" ? sectorDe(d.sector.id) : null;
    if (f2) { limites.extend(cajaDe(f2.geometry)); seleccionar(d.sector.id, false); }
    mapa.fitBounds(limites, alVolar({ padding: margen(70), maxZoom: 15.5 }));
  }

  // Las casillas de las recomendaciones se recuerdan en este navegador. La misma recomendación puede estar a la
  // vez en "Mi zona" y en una respuesta del copiloto: al marcar una, se marcan todas sus copias.
  document.addEventListener("change", e => {
    const casilla = e.target;
    if (!casilla.matches?.(".accion input")) return;
    const paso = casilla.nextElementSibling.textContent, hechas = new Set(VIGIA.leer("vigia_hechas") || []);
    hechas[casilla.checked ? "add" : "delete"](paso);
    VIGIA.guardar("vigia_hechas", [...hechas]);
    document.querySelectorAll(".accion input").forEach(otra => { if (otra.nextElementSibling.textContent === paso) otra.checked = casilla.checked; });
  });

  function tarjetaVecinos(d) {
    const v = d.reportes, n = v.cantidad;
    const fila = r => `<li><span class="dato">${hace(r.hace_minutos)}</span> · ${t("{tipo}, gravedad {gravedad}", { tipo: esc(mayuscula(ds(r.tipo))), gravedad: esc(ds(r.gravedad)) })}
      · ${esc(ds(r.donde))}${r.quebrada ? " (" + esc(r.quebrada) + ")" : ""}</li>`;
    return `<section class="tarjeta">
      <span class="rotulo"><span>${t("Reportes de vecinos")}</span><span>${t("no verificados")}</span></span>
      <p class="vecinos-cuenta"><span class="cuenta${n ? "" : " cero"}">${n}</span>
        <span>${n === 0 ? t("Sin reportes en las últimas 24 horas, ni aquí ni aguas arriba") : n === 1 ? t("1 reporte en las últimas 24 horas, aquí o aguas arriba") : t("{n} reportes en las últimas 24 horas, aquí o aguas arriba", { n })}</span></p>
      ${n ? `<ul class="vecinos">${v.reportes.slice(0, 3).map(fila).join("")}</ul>` : ""}
      <div class="fila-botones">
        <button type="button" class="boton secundario" id="zona-reportar">${ICONO_CAMARA}${t("Reportar con foto")}</button>
        <button type="button" class="enlace" id="zona-ver-reportes">${t("Ver los reportes en el mapa")}</button>
      </div>
      <p class="nota" style="margin-top:10px">${n ? esc(ds(v.nota) || "") : t("Que no haya reportes no quiere decir que no esté pasando nada: depende de que algún vecino envíe una foto.")}</p>
    </section>`;
  }

  function pintar() {
    const d = datos, nivel = d.nivel_alerta, paso = d.numero_de_nivel - 1, c = d.cadena, sim = !!d.repeticion;
    const f = frases(d), mio = guardada(), ajena = mio && mio.id !== d.sector.id;
    const total = d.niveles_posibles.length;
    const cuando = textoDeCuando(d);
    VIGIA.callar();
    caja.innerHTML = `
      <header class="zona-cabeza">
        <button type="button" class="zona-elegir" id="zona-cambiar-boton" aria-haspopup="dialog" aria-label="${t("Cambiar de zona. Ahora: {sector}", { sector: esc(d.sector.nombre) })}">
          ${ICONO.pin}<span><small class="rotulo">${ajena ? t("Estás viendo") : t("Tu zona")}</small><b>${esc(d.sector.nombre)}</b></span><span class="giro">${ICONO.flecha}</span></button>
        ${ajena ? `<button type="button" class="enlace" id="zona-volver">${t("Volver a mi zona: {sector}", { sector: esc(mio.nombre) })}</button>
                   <button type="button" class="enlace" id="zona-guardar">${t("Guardar esta como mi zona")}</button>` : ""}
      </header>
      <div class="zona-lugares" id="zona-lugares" hidden></div>
      ${notaDeZona ? `<p class="nota zona-nota">${esc(notaDeZona)}</p>` : ""}
      <div class="zona-columnas">
        <div class="zona-col">
          <section class="semaforo" style="--c:${colorNivel(nivel)}" aria-live="polite">
            <div class="semaforo-cuando">${esc(cuando)}</div>
            <div class="semaforo-nivel"><span class="chip-nivel">${nivel === "normal" ? ICONO.bien : ICONO.ojo}${esc(ds(nivel))}</span>
              <small>${t("nivel {n} de {total}", { n: d.numero_de_nivel, total })}</small></div>
            <div class="peldanos" aria-hidden="true">${d.niveles_posibles.map((n, i) => `<i${i <= paso ? ` class="on" style="--c:${colorNivel(n)}"` : ""}></i>`).join("")}</div>
            <div class="peldanos-nombres" aria-hidden="true">${d.niveles_posibles.map((n, i) => `<span${i === paso ? ' class="on"' : ""}>${esc(ds(n))}</span>`).join("")}</div>
            <h2 class="titular">${f.titular}</h2>
            <p class="subtitular">${f.apoyo}</p>
            ${f.pasado ? `<p class="subtitular">${f.pasado}</p>` : ""}
            <ul class="porque" aria-label="${t("Por qué")}">
              <li style="--c:${colorRiesgo(c.indice / 100)}">${ICONO.terreno}<span>${f.terreno}</span></li>
              <li class="${d.lluvia.estado === "sube la alerta" ? "on" : /^sin/.test(d.lluvia.estado) ? "viejo" : ""}">${ICONO.lluvia}<span>${f.lluvia}</span></li>
              <li class="${d.aviso.estado === "sube la alerta" ? "on" : /^sin (dato|actualizar)$/.test(d.aviso.estado) ? "viejo" : ""}">${ICONO.aviso}<span>${f.aviso}</span></li>
            </ul>
            <div class="semaforo-botones" id="zona-botones">
              <button type="button" class="boton secundario" id="zona-preguntar">${ICONO_CHAT}${t("Preguntar al copiloto")}</button></div>
          </section>
          <section class="tarjeta cadena">
            <span class="rotulo">${t("De la predicción a la recomendación")}</span>
            <div class="cadena-pasos">
              <button type="button" class="cadena-paso" data-abre="origen" style="--c:${colorRiesgo(c.indice / 100)}">
                <small>${t("Modelo")}</small><b class="dato">${c.indice}<small>/100</small></b><span>${esc(t("riesgo {nivel} de {peligro}", { nivel: t(c.nivel_de_riesgo), peligro: t(c.peligro) }))}</span></button>
              <span class="cadena-flecha">${ICONO.flecha}</span>
              <button type="button" class="cadena-paso" data-abre="origen" style="--c:${colorNivel(nivel)}">
                <small>${sim ? t("Nivel ese día") : t("Nivel de hoy")}</small><b class="nivel">${esc(ds(nivel))}</b><span>${esc(motivoDe(d))}</span></button>
              <span class="cadena-flecha">${ICONO.flecha}</span>
              <button type="button" class="cadena-paso" data-abre="hacer" style="--c:var(--agua-fuerte)">
                <small>${t("Qué hacer")}</small><b class="dato">${c.acciones}</b><span>${c.acciones === 1 ? t("acción para ti") : t("acciones para ti")}</span></button>
            </div>
            <button type="button" class="enlace" data-abre="origen">${t("¿De dónde sale esto?")}</button>
          </section>
          ${tarjetaHacer(d, { id: "zona-hacer" })}
          <section class="tarjeta prep-tarjeta" id="zona-preparacion" hidden></section>
        </div>
        <div class="zona-col">
          ${tarjeta48Horas(d, f)}
          ${tarjetaEspacio(d)}
          <section class="tarjeta aviso-tg" id="zona-telegram" hidden></section>
          ${tarjetaVecinos(d)}
          <section class="tarjeta cuenta-tarjeta" id="zona-cuenta" hidden></section>
        </div>
      </div>
      <nav class="telefonos" aria-label="${t("Teléfonos de emergencia")}">
        ${d.telefonos.map(x => `<a href="tel:${esc(x.numero)}"><b>${esc(x.numero)}</b><span>${esc(ds(x.nombre))}</span></a>`).join("")}</nav>
      <footer class="zona-pie">
        <p>${t("Datos: modelo de riesgo de VIGÍA (Amazon SageMaker), aviso del SENAMHI y pronóstico de lluvia GFS.")}
          <a href="/como-funciona">${t("Cómo funciona la IA y cuáles son sus límites")}</a></p>
        ${pieDeRespuesta({ fuentes: d.fuentes, aviso_legal: d.aviso_legal }).replace("<details open>", "<details>")}
      </footer>`;

    // ----- Lo que hace cada botón -----
    const por = id => caja.querySelector("#" + id);
    if (VIGIA.hayVoz) por("zona-botones").prepend(botonOir(() => paraOir(d, f)));
    por("zona-cambiar-boton").onclick = cambiarDeZona;
    if (ajena) {
      por("zona-volver").onclick = () => { quitarSectorDelEnlace(); elegir(mio.id, { guardar: false }); };
      por("zona-guardar").onclick = () => {
        quitarSectorDelEnlace();
        guardarZona();
        avisar(t("Listo: {sector} es tu zona.", { sector: d.sector.nombre }));
        pintar();
      };
    }
    por("zona-preguntar").onclick = () => irA("copiloto");
    caja.querySelectorAll("[data-abre]").forEach(b => b.onclick = () => b.dataset.abre === "origen" ? verDeDondeSale()
      : por("zona-hacer")?.scrollIntoView({ behavior: VIGIA.pocoMovimiento() ? "auto" : "smooth", block: "start" }));
    const botonEspacios = caja.querySelector(".ver-espacios");
    if (botonEspacios) botonEspacios.onclick = () => verEspacios(d);
    por("zona-reportar").onclick = () => document.getElementById("reportar-boton").click();
    por("zona-ver-reportes").onclick = () => { irA("mapa"); abrirPanel("panel-avisos"); };
    pintarTelegram(d);
    document.dispatchEvent(new Event("vigia:zona-pintada"));     // web/prepara.js llena la tarjeta "Tu preparación"
  }

  // Suscribirse a este sector en Telegram: el enlace abre el bot con el sector ya elegido (bot/bot.py, /start s_<id>)
  async function pintarTelegram(d) {
    await pedirTelegram;
    const tarjeta = caja.querySelector("#zona-telegram");
    if (!tarjeta || datos !== d || !telegram.telegram_enlace) return;
    const directo = `${telegram.telegram_enlace}?start=s_${encodeURIComponent(d.sector.id)}`;
    tarjeta.hidden = false;
    tarjeta.innerHTML = `<span class="rotulo">Telegram</span>
      <div class="telegram">
        <img class="qr" src="/api/telegram/qr.svg?sector=${encodeURIComponent(d.sector.id)}" width="92" height="92" loading="lazy" alt="${t("Código QR que abre el bot de VIGÍA en Telegram")}">
        <div><h3>${t("Que tu celular te avise")}</h3>
          <p>${t("Suscríbete a {sector}: te llega un mensaje si sube su nivel de alerta o si un vecino reporta un huaico o una inundación aguas arriba.", { sector: esc(d.sector.nombre) })}</p>
          <p><a class="boton" href="${esc(directo)}" target="_blank" rel="noopener">${ICONO_TELEGRAM}${t("Avísame por Telegram")}</a></p>
          <p class="nota">${t("Es gratis. De ti solo se guarda el número del chat: ni tu nombre ni tu teléfono.")}</p></div>
      </div>`;
  }

  // ----- Arranque y cambios que vienen de fuera -----
  function arrancar() {
    const pedida = new URLSearchParams(location.search).get("sector"), mia = guardada();
    // Un enlace con ?sector=… muestra ese sector aquí, salvo que el enlace pida el mapa (ahí se abre su ficha)
    if (pedida && document.body.dataset.vista !== "mapa") elegir(pedida, { guardar: false });
    else if (mia) elegir(mia.id, { guardar: false });
    else pintarVacio();
  }
  // Cambió "mi sector" en otro lado (la estrella de la ficha, "Olvidar" en Ajustes)
  document.addEventListener("vigia:zona", () => {
    if (avisando) return;
    const mia = guardada();
    if (!mia) { if (zona) pintarVacio(); }
    else if (!zona || zona.id !== mia.id) elegir(mia.id, { guardar: false });
    else if (datos) pintar();
  });
  // Otro día (modo Repetición) o datos nuevos del aviso y la lluvia; un reporte o un aviso nuevo
  document.addEventListener("vigia:dia", () => cargar({ esqueleto: !datos }));
  document.addEventListener("vigia:avisos", () => cargar());
  // Al volver a esta vista después de un rato, se piden los datos otra vez
  document.addEventListener("vigia:vista", e => {
    if (e.detail.vista === "zona" && zona && Date.now() - cargado > MINUTOS_PARA_REFRESCAR * 60 * 1000) cargar();
  });
  addEventListener("vigia:ajustes", e => { if (e.detail.clave === "colores" && datos) pintar(); });
  setInterval(() => { if (document.body.dataset.vista === "zona") cargar(); }, 5 * 60 * 1000);
  // Lo que usa el copiloto (web/copiloto.js) para armar sus respuestas con las mismas frases y tarjetas
  // y "Prepárate en 5 pasos" (web/prepara.js) para elegir la zona con el mismo buscador
  window.ZONA = { ICONO, frases, textoDeCuando, tarjetaHacer, tarjeta48Horas, tarjetaEspacio, verEspacios, cambiarDeZona,
                  guardada, sinEtiquetas, buscador, sectores: () => sectores,
                  elegir: (id, nota) => { quitarSectorDelEnlace(); elegir(id, { nota }); } };
  arrancar();
})();
