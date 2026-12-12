/* VIGÍA · Copiloto: lo que se suma al chat de index.html.

   · Preguntas con botón: tres o cuatro, según el nivel de alerta de la zona elegida. Las responde el servidor con
     los datos de la zona (GET /api/copiloto, app/copiloto.py), SIN Gemini: salen al instante y no tienen límite.
   · Tarjetas: cada respuesta, con botón o escrita, trae "tarjetas" con los datos (nivel, lista para marcar,
     lluvia, espacio abierto, teléfonos). Se pintan con las mismas funciones que "Mi zona" (window.ZONA).
   · Botones de cada respuesta: "Escuchar", "Enviar a mi familia" y, si hay algo marcado, "Ver en el mapa".
   · Si Gemini no está disponible, una pregunta escrita se responde igual con los datos de la zona, y se dice.

   Se carga después de zona.js. Del script de index.html usa: burbuja, pieDeRespuesta, botonOir, conversacion,
   esperando, preguntar, PREGUNTAS_DE_EJEMPLO, fechaSim, fechaCorta, colorNivel, colorRiesgo, irA, abrirPanel…
   El script de index.html lo llama por window.COPILOTO. */
(() => {
  const caja = document.getElementById("sugerencias");
  const svg = trazos => `<svg viewBox="0 0 24 24" aria-hidden="true">${trazos}</svg>`;
  const ICONO_RAYO = svg(`<path d="M13 3 5.5 13.5H11L10 21l7.5-10.5H12z"/>`);
  const ICONO_FAMILIA = svg(`<path d="M12 15V4M8 7.5 12 4l4 3.5"/><path d="M6 12v6.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V12"/>`);
  const ESPERA = () => `${t("Consultando los datos")}<span class="puntos"><i></i><i></i><i></i></span>`;
  let turno = 0;        // para descartar una lista de preguntas que llega tarde
  let saludo = null;    // la primera burbuja: cambia con la zona mientras no se haya preguntado nada

  // ----- Tarjetas -----
  // Cada tarjeta da su HTML (una sola <section>), lo que se lee en voz alta, lo que se envía y, si tiene botones, cómo activarlos
  function una(c, conMapa) {
    const limpio = ZONA.sinEtiquetas;
    if (c.tipo === "nivel") {
      const f = ZONA.frases(c), paso = c.numero_de_nivel - 1, total = c.niveles_posibles.length;
      const cuando = c.repeticion ? t("Alerta el {fecha}:", { fecha: fechaCorta(c.fecha_simulada) }) : t("Alerta hoy:");
      // Al enviarlo no se repite el nombre del sector: va en el encabezado del mensaje
      const texto = conSector => [conSector ? `${c.sector.nombre}.` : "", `${cuando} ${ds(c.nivel_alerta)}.`, f.titular, f.terreno, f.lluvia, f.aviso, f.apoyo, f.pasado]
        .filter(Boolean).map(limpio).join(" ");
      return { oir: () => texto(true), enviar: () => texto(false), html: `<section class="tarjeta ficha-nivel" style="--c:${colorNivel(c.nivel_alerta)}">
        <span class="rotulo"><span>${esc(c.sector.nombre)}</span><span>${esc(ZONA.textoDeCuando(c))}</span></span>
        <div class="semaforo-nivel"><span class="chip-nivel">${c.nivel_alerta === "normal" ? ZONA.ICONO.bien : ZONA.ICONO.ojo}${esc(ds(c.nivel_alerta))}</span>
          <small>${t("nivel {n} de {total}", { n: c.numero_de_nivel, total })}</small></div>
        <div class="peldanos" aria-hidden="true">${c.niveles_posibles.map((n, i) => `<i${i <= paso ? ` class="on" style="--c:${colorNivel(n)}"` : ""}></i>`).join("")}</div>
        <p class="ficha-titular">${f.titular}</p>
        <ul class="porque" aria-label="${t("Por qué")}">
          <li style="--c:${colorRiesgo(c.cadena.indice / 100)}">${ZONA.ICONO.terreno}<span>${f.terreno}</span></li>
          <li class="${c.lluvia.estado === "sube la alerta" ? "on" : /^sin/.test(c.lluvia.estado) ? "viejo" : ""}">${ZONA.ICONO.lluvia}<span>${f.lluvia}</span></li>
          <li class="${c.aviso.estado === "sube la alerta" ? "on" : /^sin (dato|actualizar)$/.test(c.aviso.estado) ? "viejo" : ""}">${ZONA.ICONO.aviso}<span>${f.aviso}</span></li>
        </ul>
        <p class="nota">${f.apoyo}${f.pasado ? " " + f.pasado : ""}</p>
      </section>` };
    }
    if (c.tipo === "lista") {
      const q = c.que_hacer;
      if (!q.hay_dato) return null;
      const momento = q.recomendaciones[0].momento, nota = c.si_ocurre ? ds(c.nota) : "";
      return {
        html: ZONA.tarjetaHacer(c, { rotulo: c.si_ocurre ? t("Si ya está ocurriendo") : t("Qué hacer ahora") }),
        // Las recomendaciones oficiales están en español: en voz alta solo se leen con la página en español
        oir: () => [nota, VIGIA.idioma === "es" ? `${momento}: ${q.acciones.join(" ")}` : ""].filter(Boolean).join(" "),
        enviar: () => [nota, `${momento}:`, ...q.acciones.map(paso => "• " + paso), `${t("Fuente:")} ${q.url}`].filter(Boolean).join("\n"),
      };
    }
    if (c.tipo === "lluvia") {
      const f = ZONA.frases(c), texto = limpio(`${f.lluvia} ${f.aviso}`);
      return { html: ZONA.tarjeta48Horas(c, f), oir: () => `${c.sector.nombre}. ${texto}`, enviar: () => texto };
    }
    if (c.tipo === "espacio") {
      const e = c.espacio_abierto, x = e.lugar, html = ZONA.tarjetaEspacio(c, { conBoton: conMapa });
      if (!html) return null;
      const texto = () => [
        x ? `${e.cumple_el_criterio ? t("Espacio abierto más cercano") : t("Espacio abierto menos expuesto")}: ${mayuscula(ds(x.nombre))}, ${distancia(x.distancia_m)} `
            + t("hacia el {rumbo}, desde el centro del sector", { rumbo: t(x.rumbo) }) + "." : "",
        e.cumple_el_criterio ? "" : ds(e.mensaje) || "", ds(e.advertencia) || ""].filter(Boolean).join(" ");
      return { html, oir: texto, enviar: texto,
               activar: seccion => { const boton = seccion.querySelector(".ver-espacios"); if (boton) boton.onclick = () => ZONA.verEspacios(c); } };
    }
    if (c.tipo === "telefonos") {
      const texto = () => t("Teléfonos de emergencia") + ": " + c.telefonos.map(x => `${x.numero} (${ds(x.nombre)})`).join(", ") + ".";
      return { oir: texto, enviar: texto, html: `<section class="tarjeta"><span class="rotulo">${t("Teléfonos de emergencia")}</span>
        <nav class="telefonos" aria-label="${t("Teléfonos de emergencia")}">
          ${c.telefonos.map(x => `<a href="tel:${esc(x.numero)}"><b>${esc(x.numero)}</b><span>${esc(ds(x.nombre))}</span></a>`).join("")}</nav></section>` };
    }
    return null;
  }

  // Las tarjetas de una respuesta. conMapa: la tarjeta del espacio abierto lleva su propio botón "Ver en el mapa"
  function tarjetas(lista, { conMapa = true } = {}) {
    const partes = (lista || []).map(c => una(c, conMapa)).filter(Boolean);
    return {
      html: partes.length ? `<div class="fichas">${partes.map(p => p.html).join("")}</div>` : "",
      oir: () => partes.map(p => p.oir()).filter(Boolean).join(" "),
      enviar: () => partes.map(p => p.enviar()).filter(Boolean).join("\n\n"),
      activar: div => div.querySelectorAll(".fichas > section").forEach((seccion, i) => partes[i]?.activar?.(seccion)),
    };
  }

  // ----- Botones de cada respuesta -----
  // "Enviar a mi familia": en celular abre el menú de compartir (WhatsApp, SMS…); en computadora, WhatsApp.
  // El mensaje sale del celular de la persona: no pasa por VIGÍA ni se guarda.
  function enviarALaFamilia(texto, sector) {
    const mensaje = [
      fechaSim ? t("SIMULACIÓN · {fecha} · así habría respondido VIGÍA ese día. No es la situación actual.", { fecha: fechaCorta(fechaSim) }) : "",
      "VIGÍA" + (sector ? " · " + sector : ""),
      String(texto).replace(/\*\*/g, "").trim(),
      "",
      t("VIGÍA no reemplaza las alertas oficiales. Emergencias: 115 (Defensa Civil), 116 (Bomberos), 105 (Policía)."),
      enlaceDe(sector),
    ].filter((linea, i) => linea || i === 3).join("\n");
    if (navigator.share && esCelular()) { navigator.share({ text: mensaje }).catch(() => {}); return; }
    window.open("https://wa.me/?text=" + encodeURIComponent(mensaje), "_blank", "noopener");
  }

  // oir y enviar son funciones: devuelven el texto en el momento de tocar el botón
  // guardarAudio: false en las respuestas a preguntas escritas (no se repiten: su audio no se guarda)
  function botones(div, { oir, enviar, sector = "", verMapa = false, guardarAudio = true }) {
    const fila = document.createElement("div");
    fila.className = "msg-botones";
    if (VIGIA.hayVoz) fila.appendChild(botonOir(oir, { guardar: guardarAudio }));
    const familia = document.createElement("button");
    familia.type = "button";
    familia.className = "oir";
    familia.innerHTML = `${ICONO_FAMILIA}<span>${t("Enviar a mi familia")}</span>`;
    familia.onclick = () => enviarALaFamilia(enviar(), sector);
    fila.appendChild(familia);
    if (verMapa) {       // el copiloto tapa el mapa: un botón lleva a ver lo que se acaba de marcar
      const ver = document.createElement("button");
      ver.type = "button";
      ver.className = "ver-mapa";
      ver.textContent = t("Ver en el mapa");
      ver.onclick = () => { irA("mapa"); if (esCelular()) abrirPanel(null); };
      fila.appendChild(ver);
    }
    div.appendChild(fila);
  }

  // Gemini no respondió y no se sabe de qué zona se habla: se dice cómo seguir sin la IA
  function sinRespuesta(div) {
    const p = document.createElement("p");
    if (ZONA.guardada()) p.textContent = t("Las preguntas con botón siguen funcionando: no usan la IA.");
    else {
      p.textContent = t("Elige tu zona y te respondo con sus datos, sin la IA.") + " ";
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "enlace";
      boton.textContent = t("Elegir mi zona");
      boton.onclick = ZONA.cambiarDeZona;
      p.appendChild(boton);
    }
    div.insertBefore(p, div.querySelector("details, .legal"));
  }

  // ----- Preguntas con botón -----
  function ponerPreguntas(r) {
    caja.innerHTML = `<span class="rotulo sug-rotulo">${ICONO_RAYO}${t("Al instante, con los datos de {sector}", { sector: esc(r.sector.nombre) })}</span>`;
    for (const p of r.preguntas) {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "rapida";
      boton.textContent = ds(p.pregunta);
      boton.onclick = () => responder(p, r.sector);
      caja.appendChild(boton);
    }
    caja.scrollLeft = 0;     // en celular la fila se desliza de lado: vuelve al principio
  }

  // Sin zona elegida (o si no se pudieron pedir las preguntas): elegir la zona y las preguntas de ejemplo, que van a la IA
  function ponerEjemplos(conElegir) {
    caja.innerHTML = "";
    if (conElegir) {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "rapida";
      boton.innerHTML = `${ZONA.ICONO.pin}<span>${t("Elegir mi zona")}</span>`;
      boton.onclick = ZONA.cambiarDeZona;
      caja.appendChild(boton);
    }
    for (const p of PREGUNTAS_DE_EJEMPLO) {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "ejemplo";
      boton.textContent = p;
      boton.onclick = () => preguntar(p);
      caja.appendChild(boton);
    }
  }

  async function pintarPreguntas() {
    const mio = ++turno, zona = ZONA.guardada();
    if (!zona) { ponerEjemplos(true); return; }
    const r = await fetch(`/api/copiloto?sector_id=${encodeURIComponent(zona.id)}${fechaSim ? "&fecha=" + fechaSim : ""}`)
      .then(x => x.ok ? x.json() : null).catch(() => null);
    if (mio !== turno) return;
    if (r?.ok) ponerPreguntas(r);
    else ponerEjemplos(false);
  }

  async function responder(p, sector) {
    if (esperando) return;
    esperando = true;
    document.querySelector("#chat-form button").disabled = true;
    caja.classList.add("usado");
    const textoDeLaPregunta = ds(p.pregunta);
    const pregunta = burbuja("usuario", esc(textoDeLaPregunta));
    const espera = burbuja("asistente pensando", ESPERA());
    const r = await fetch(`/api/copiloto?sector_id=${encodeURIComponent(sector.id)}&pregunta=${encodeURIComponent(p.clave)}${fechaSim ? "&fecha=" + fechaSim : ""}`)
      .then(x => x.ok ? x.json() : null).catch(() => null);
    if (!r?.ok) {
      espera.className = "msg asistente error";
      espera.innerHTML = `<p>${esc(r ? ds(r.mensaje) || t("El servidor no pudo responder.") : t("No hay conexión con el servidor."))}</p>
        <p>${t("Si hay una emergencia llama al 115 (Defensa Civil), 116 (Bomberos) o 105 (Policía).")}</p>`;
    } else {
      const tj = tarjetas(r.tarjetas);
      espera.className = "msg asistente con-fichas";
      espera.innerHTML = (r.repeticion ? `<div class="sim">${t("SIMULACIÓN · {fecha}", { fecha: fechaCorta(r.fecha_simulada) })}</div>` : "")
        + `<p class="sin-ia">${ICONO_RAYO}<span>${t("Respuesta al instante con los datos de {sector}. No usa IA generativa.", { sector: esc(r.sector.nombre) })}</span></p>`
        + (tj.html || `<p>${t("No hay datos para responder esta pregunta.")}</p>`)
        + pieDeRespuesta({ fuentes: r.fuentes, aviso_legal: r.aviso_legal });
      tj.activar(espera);
      botones(espera, { oir: tj.oir, enviar: tj.enviar, sector: r.sector.nombre });
      // Queda en la conversación: si después se escribe una pregunta, la IA sabe de qué se venía hablando
      conversacion.push({ rol: "usuario", texto: textoDeLaPregunta }, { rol: "asistente", texto: tj.enviar() });
      ponerPreguntas(r);     // el nivel pudo cambiar desde que se pintaron los botones
    }
    const lista = document.getElementById("mensajes");
    lista.scrollTop += pregunta.getBoundingClientRect().top - lista.getBoundingClientRect().top - 8;
    esperando = false;
    document.querySelector("#chat-form button").disabled = false;
  }

  // ----- Saludo -----
  function saludar() {
    const zona = ZONA.guardada();
    const html = zona
      ? `<p>${t("Hola, soy <b>VIGÍA</b>. Tu zona es <b>{sector}</b>.", { sector: esc(zona.nombre) })}</p>
         <p>${t("Toca una pregunta de abajo: se responde al instante con los datos de tu zona. O escribe la tuya: la responde la IA con las mismas fuentes.")}</p>`
      : `<p>${t("Hola, soy <b>VIGÍA</b>. Dime en qué barrio o sector de Lurigancho-Chosica estás y te digo el riesgo de huaico o inundación, si hay aviso del SENAMHI, la lluvia esperada y qué hacer.")}</p>
         <p>${t("Respondo solo con datos y te muestro la fuente y la hora de cada uno.")}</p>`;
    if (saludo) saludo.innerHTML = html;
    else saludo = burbuja("asistente", html);
  }

  window.COPILOTO = { tarjetas, botones, sinRespuesta };
  saludar();
  pintarPreguntas();
  // Otra zona u otro día: cambian las preguntas (dependen del nivel) y, si no se ha preguntado nada, el saludo
  document.addEventListener("vigia:zona", () => { if (!conversacion.length) saludar(); pintarPreguntas(); });
  document.addEventListener("vigia:dia", pintarPreguntas);
})();
