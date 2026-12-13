# VIGÍA — instrucciones para Claude Code

VIGÍA convierte la predicción de un modelo de riesgo de huaicos en una recomendación clara: qué tan en riesgo está tu zona de Lurigancho-Chosica (Lima, Perú) en las próximas 48 h y qué hacer. Se usa desde la web y desde Telegram.

Proyecto para el **Reto 1 · Copilotos inteligentes** (AWS): pide un modelo predictivo hecho en Amazon SageMaker y un asistente que convierta la predicción en una recomendación clara. Entrega: lunes 14 dic 2026 (meta del equipo: 20:00; límite real: martes 15 a las 00:59, hora de Lima). El código se congela el domingo 13 a las 23:00. Equipo: Jessica y Eduardo, cada uno en su PC con Windows; la PC principal es la de Jessica.

**El plan es `PLAN-VIGIA-AWS.md`, y es el único.** Se sube a GitHub como cualquier archivo (decisión de Jessica, 12 dic: Eduardo trabaja con él); no ponerlo en `.gitignore`. Antes de empezar una tarea, leer la sección del plan que le toca; al terminarla, marcarla ahí. Como el repo es público, en el plan no se escriben claves, tokens ni correos.

## Reglas que no se rompen

1. **Secretos.** Nunca leas, muestres, edites ni subas `.env`. Las variables que existen están en `.env.example` (`GEMINI_API_KEY`, `GEMINI_MODEL`, `AWS_REGION`, `VIGIA_BUCKET`, `POLLY_VOZ`, `TELEGRAM_BOT_TOKEN`, `EE_PROJECT` y varias opcionales). El código las lee con `python-dotenv`. Si hace falta una variable nueva, agrégala a `.env.example` con un valor de ejemplo y avísame para que yo la llene en mi `.env`. No pongas claves en el código, en logs ni en mensajes de commit. No cifres ni muevas `.env`. Jessica y Eduardo se pasan el archivo `.env` entre ellos por un canal privado (WhatsApp, Drive privado), nunca por git. Las credenciales de AWS nunca van en `.env`: en las PCs salen de `aws login` y en el servidor, del rol de la instancia.
2. **Entorno idéntico en las dos PCs.** Usa solo `uv`:
   - Correr: `uv run python ...` / `uv run uvicorn app.main:app --reload`
   - Agregar librería: `uv add nombre` (nunca `pip install`, nunca editar `uv.lock` a mano).
   - Pruebas: `uv run pytest` antes de cada push (364 pruebas, entre 15 y 45 s).
   - Python fijado en 3.12 (`.python-version`). No lo cambies.
   - No subas `.venv/`. No cambies `.gitignore` para incluir `.env` o `.venv`.
3. **Terminal:** Windows PowerShell. Da comandos para PowerShell, no para bash.
4. **Correr cosas:** puedes correr sin preguntar todo lo que el proyecto necesite: scripts, servidor, bot, pruebas y Earth Engine. Los archivos de `data/` deben ser iguales en ambas PCs: si vuelves a generar alguno (`descargar_osm.py`, `crear_sectores.py`, Earth Engine), avisa qué cambió y súbelo para que el otro lo baje con `git pull`. Excepción: `data/pronostico.json` y `data/senamhi/aviso_hoy.json` no están en git; cada PC los baja sola con `app/actualizar.py`.
5. **Git:** repositorio `https://github.com/jessicasb20/VIGIA` (público). Puedes hacer commit y `git push` normal sin preguntar. Antes de cada commit, muestra `git status` y confirma que no aparecen `.env` ni `.venv`. `git reset --hard` y `git push --force` siguen prohibidos sin preguntarme.
6. **AWS:** antes de crear o modificar cualquier recurso, explícame para qué sirve y cuánto cuesta aproximadamente, y espera mi autorización explícita. Todo en `us-east-2` y con `--profile bootcamp`. No escribas en el repo (que es público) números de cuenta de AWS, ARN completos ni nombres de recursos ajenos a VIGÍA. No pasar a plan de pago ni activar funciones avanzadas. Lo que se enciende y cobra por hora (notebook, EC2) se detiene al terminar. El detalle está en la sección "AWS".

Jessica pregunta en lenguaje llano y no siempre conoce los comandos: darle los pasos completos en PowerShell (abrir la web: `uv run uvicorn app.main:app --reload` y luego http://localhost:8000).

## Estructura

```
PLAN-VIGIA-AWS.md  El plan de trabajo (único plan vigente)
app/main.py        FastAPI: sirve web/index.html, /como-funciona (y /how-it-works), los archivos de web/ y la API (/api/mi_zona, /api/copiloto, /api/chat, /api/voz, /api/simulacion/yaku, /api/capas, /api/sectores, /api/aviso, /api/modelo, /api/resumen, /api/reglas, /api/config, /api/telegram/qr.svg y las herramientas)
app/asistente.py   Asistente: responder(mensajes, fecha, zona). Gemini pide herramientas, este archivo las ejecuta y junta las fuentes y las tarjetas
app/copiloto.py    Lo que el copiloto responde SIN Gemini: preguntas con botón según el nivel de la zona, tarjetas de cada respuesta y respaldo con datos si Gemini falla
app/herramientas.py  Funciones que usa el asistente (ubicar, riesgo, aviso, lluvia, punto seguro, qué hacer, alerta, aguas abajo, reportes) y mi_zona, que las junta para la pantalla principal; solo leen data/
app/voz.py         Voz con Amazon Polly: audio(texto, idioma, guardar) devuelve el MP3 y lo guarda en el bucket (audios/). Lo usa POST /api/voz
app/red.py         direccion_de(request): la dirección IP que cuenta para los límites por persona (detrás de CloudFront, la que pone CloudFront)
app/gemini.py      Llamada a Gemini con timeout, reintentos y modelos de respaldo: generar(contents, config). Úsala siempre
app/vision.py      clasificar_foto(bytes): huaico / inundación / nada, gravedad, confianza (Gemini visión)
app/db.py          SQLite (vigia.db, no va a git): suscriptores, reportes, avisos enviados, modo Repetición de cada chat
app/avisos.py      Reglas de "la quebrada avisa" (procesar_reporte) y avisos por subida de nivel (revisar_niveles). Decide y arma los textos; no envía
app/actualizar.py  Baja solo el aviso del SENAMHI y el pronóstico cuando están viejos (lo llaman la web y el bot)
app/reportes_web.py  Reporte con foto desde la web: POST /api/reportar. Verifica el token de Google, aplica las mismas reglas que Telegram (avisos.procesar_reporte) y no guarda la foto
app/telegram.py    Envía avisos por Telegram desde el servidor (enviar), usuario del bot (nombre_del_bot), enlace y código QR
app/simulacion.py  Los cinco momentos de la simulación guiada de Yaku: GET /api/simulacion/yaku?sector_id=. Solo lee (modo Repetición de herramientas.py y el texto de avisos.texto_aviso); el reporte del vecino es RECREADO y se dice
web/index.html     La página, con sus cuatro vistas: Mi zona (la entrada), Copiloto, Mapa (MapLibre GL JS 4.7.1, sin frameworks ni compilación) y Prepárate. Arriba, la barra (aviso, lluvia, botón "Ciclón Yaku", 115/116/105, ES/EN, ajustes); la navegación entre vistas va abajo en celular y a la izquierda en pantalla grande. En el mapa: el panel Hoy / Sectores / Avisos / Capas (tres interruptores y "Más capas") y el botón "Reportar". Aquí está también el chat (pregunta escrita)
web/zona.js        Vista "Mi zona": semáforo, el porqué, la cadena índice → nivel → acciones, "¿De dónde sale esto?", qué hacer, la tarjeta "Tu preparación", 48 horas, espacio abierto, Telegram, reportes y teléfonos. Publica window.ZONA para el copiloto y para Prepárate (buscador, sectores, elegir)
web/zona.css       Estilos de las vistas, la navegación, Mi zona y las tarjetas del copiloto
web/prepara.js     Vista "Prepárate en 5 pasos" (#preparate), el plan familiar, la tarjeta "Tu preparación" de Mi zona y la bienvenida de la primera vez. Sin Gemini y sin enviar nada al servidor. Trae su propio diccionario en inglés. Publica window.PREPARA
web/prepara.css    Estilos de Prepárate, de su tarjeta en Mi zona y de la bienvenida
web/yaku.js        Simulación guiada "Revive el ciclón Yaku": el botón de la barra (reemplaza a la lista de fechas, que sigue existiendo oculta), la guía de 5 momentos y la franja amarilla con "Salir". Trae su propio diccionario en inglés. Publica window.YAKU
web/yaku.css       Estilos de la simulación guiada
web/copiloto.js    Copiloto: preguntas con botón (GET /api/copiloto, sin Gemini), tarjetas en cada respuesta, "Escuchar" y "Enviar a mi familia"
web/inicio.js      Del mapa: panel "Hoy" (¿dónde vives?, resumen del distrito, cuánto acierta el modelo, Telegram con QR, mi zona), ficha del sector y ventana de ajustes
web/reportar.js    Ventana "Reportar con foto", guiada en tres pasos (foto reducida a 1600 px → lugar → enviar, con la sesión de Google dentro del tercero) y una pantalla final que explica qué pasó. Modo práctica: REPORTAR.practicar({ alTerminar }), que no envía nada. Trae su propio diccionario en inglés
web/reportar.css   Estilos del reporte guiado (antes los inyectaba el JS)
web/ejemplo-reporte.svg  El dibujo que usa la práctica de reporte en vez de una foto
web/comun.js       Lo común a las páginas: objeto VIGIA (t(), traducciones, deServidor, ajustes guardados, leer en voz alta: VIGIA.decir pide el audio a /api/voz y, si falla, lee el navegador)
web/textos-en.js   Diccionario en inglés de index.html, inicio.js, zona.js y copiloto.js (prepara.js, yaku.js y reportar.js llevan el suyo)
web/como-funciona.html  Página "Cómo funciona la IA", bilingüe (pares <span lang="es"> / <span lang="en">); los números los lee de la API
pruebas/           Pruebas automáticas: uv run pytest (364; no usan internet, Gemini, Telegram, Google ni AWS). test_mi_zona.py y test_copiloto.py son las del Bloque B; test_prepara.py, test_yaku.py y test_reporte_guiado.py, las de los Bloques C y D (leen el código de la web: reglas de texto, que no se llame a Gemini, que la práctica no envíe nada); test_voz.py usa un Polly y un bucket de mentira. preguntas.csv: las 30 preguntas del asistente. datos/: copias fijas del aviso y el pronóstico
bot/bot.py         Bot de Telegram, python-telegram-bot en modo polling: preguntas, /suscribir, /riesgo, /baja, foto + ubicación, /repeticion, /hoy
scripts/           Descarga de OSM, sectores, aviso del día (descargar_aviso.py), pruebas de Gemini/Earth Engine/asistente, verificar_entorno.py, arrancar_servidor.py (web + bot en el servidor), desplegar.sh (enciende el contenedor en el servidor de AWS), ee_sesion.py (Earth Engine con cuenta de servicio)
scripts/ee_grilla.py     Saca de Earth Engine data/grilla.csv (un punto cada 60 m con las variables del terreno) y agrega "inundable" a data/entrenamiento.csv
notebooks/entrenar.ipynb El cuaderno de SageMaker, YA EJECUTADO (es la evidencia del entrenamiento): entrena, valida y predice la grilla
scripts/aplicar_riesgo.py  Pasa a la app los resultados del cuaderno (data/sagemaker/): escribe sectores.geojson, modelo_metricas.json, riesgo.png y el índice de puntos_seguros.geojson
data/              GeoJSON (limite, barrios, colegios, salud, refugios, sectores), tablas del modelo (entrenamiento.csv, grilla.csv) y data/senamhi/aviso_hoy.json
data/sagemaker/    Los resultados tal como salieron de SageMaker: metricas.json, riesgo_sectores.json y riesgo_grilla.csv. No editar a mano
data/ingemmet/     Peligros geológicos del INGEMMET: procesos (polígonos), inventario y zonas_criticas (puntos)
Dockerfile         Imagen del servidor (python:3.12-slim + uv; arranca scripts/arrancar_servidor.py)
docs/aws.md        Cómo está publicada en AWS y cómo se actualiza, se suben las claves, se ven los registros y se apaga
.claude/settings.json   Permisos de Claude Code: bloquea leer/editar .env, pip install y git push --force
```

## Convenciones

- Todo en Python. Código simple que los dos puedan leer; comentarios y mensajes al usuario en español.
- Textos y documentación (README, plan, guías): en español. El `README.md` sigue el esquema de la sección 14 del plan y marca como pendiente lo que todavía no existe: al terminar una función, actualizar su fila en "Estado del proyecto". La web es bilingüe (ES / EN) y cada texto nuevo necesita su traducción.
- Gemini (librería `google-genai`): siempre con timeout (`types.HttpOptions(timeout=20_000)`), reintentos y modelos de respaldo ante 429/500/503/504: `GEMINI_MODEL` → `gemini-3.6-flash` → `gemini-3.5-flash-lite`. Atrapa `errors.APIError` y `httpx2.TransportError`, no `Exception` (ojo: `google-genai` usa `httpx2`, no `httpx`; con `httpx.TransportError` los cortes de red no se atrapan). El SDK manda ese timeout al servidor como plazo: si el modelo tarda más de 20 s responde 504 (no es que el modelo no exista), así que 504 se trata igual que 503. Con 404 (modelo no disponible para la clave) se pasa al siguiente sin reintentar. Ejemplo de referencia: `scripts/probar_gemini.py`.
- No enviar nombres ni teléfonos de usuarios a Gemini (nivel gratuito).
- Cada respuesta del asistente cita fuente y hora del dato y aclara que no reemplaza alertas oficiales.
- Nunca escribir "evacúa", ni prometer tiempos de llegada, ni decir que un lugar es seguro. VIGÍA nunca emite "alarma". El nivel va siempre escrito, no solo en color. El riesgo es un índice relativo de 0 a 100, nunca un "%".
- Earth Engine calcula una vez y guarda GeoJSON en `data/`; la web y el bot solo leen esos archivos.
- Voz: `app/voz.py` usa boto3 con el perfil `bootcamp` en las PCs (si existe) y con el rol de la instancia en el servidor. La sesión de `aws login` necesita `boto3[crt]` (por eso está así en `pyproject.toml`). Las pruebas no usan AWS: `pruebas/conftest.py` deja la voz sin clientes. Si se cambia `MAX_CARACTERES`, cambiar también `VOZ_MAX` en `web/comun.js` (lo vigila `test_voz.py`). El registro nunca lleva el texto leído. "Escuchar" llama a `VIGIA.decir(texto, alTerminar, { guardar })`; con `guardar: false` (respuestas a preguntas escritas) el audio no va al bucket.
- AWS CLI desde Git Bash (lo que usa Claude): poner `MSYS_NO_PATHCONV=1`, o `/vigia/app` se convierte en una ruta de Windows; un archivo creado con `aws ... --output text > archivo` sale con finales de línea de Windows (la llave `.pem` dio "invalid format" hasta quitárselos).
- `.env`: Claude tampoco puede leerlo a través de `python-dotenv` (el clasificador de permisos lo bloquea, y está bien así). Para saber si una variable está bien puesta se prueba la función que la usa.
- Para ver la web sin que nadie mande capturas: con el servidor corriendo, un script de Playwright con el Edge instalado (`uv run --with playwright python script.py`, `p.chromium.launch(channel="msedge", headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])`). La página entra por Mi zona: el mapa se ve en `/#mapa` y el copiloto en `/#copiloto`. El mapa es la variable global `mapa` (`page.evaluate("mapa.jumpTo(...)")`). Playwright no está en el proyecto a propósito. Ojo: después de dibujar un recorrido `mapa.loaded()` queda en falso (la línea se anima): esperar con `!mapa.isMoving()`. Para no gastar Gemini, responder `/api/chat` de mentira con `page.route`.
- `uv run --with playwright ...` a veces falla al arrancar con "Acceso denegado (os error -2147024891)" o "El sistema no puede abrir el dispositivo o archivo especificado (os error -2147024786)": es pasajero (el entorno temporal recién creado); repetir el comando. Con Docker Desktop abierto salen errores `ERR_NETWORK_CHANGED` en los mosaicos del mapa: es la red de la PC, no la web.
- Diseño de la web (las reglas están también en el comentario de arriba del CSS de `web/index.html`; el plan mantiene los colores y las letras):
  - Fondo oscuro; todos los grises tiran a azul (`--tinta-0` a `--tinta-3`).
  - UN solo color de interfaz, el agua (`--agua`, celeste): botones, selección, enlaces y quebradas. Los colores cálidos son solo datos: riesgo (verde `--bajo` → ámbar `--medio` → rojo `--alto`), avisos, reportes, emergencia y simulación (amarillo). No usar un color cálido para decorar ni el celeste para un dato.
  - Dos letras: Archivo (texto; en mayúsculas estrechas para rótulos) y Martian Mono (solo medidas: horas, mm, índices). Vienen de Google Fonts.
  - Los 115 / 116 / 105 siempre a la vista (en celular también dentro del chat). El cartel amarillo rayado es solo para la simulación.
  - Celular (≤ 760 px): barra en dos filas, hoja de abajo, chat a pantalla completa. Pensar primero en el celular.
  - Mapa base: OpenFreeMap (gratis, sin clave) pintado con los colores de la página; si no responde en 8 s, el de OpenStreetMap oscurecido. CARTO ya no sirve sin clave. Relieve: Terrain Tiles en AWS. Tres capas invisibles (`marca-base`, `marca-areas`, `marca-rotulos`) fijan el orden: una capa nueva se agrega con `mapa.addLayer(capa, "marca-areas")` si es un área y sin segundo argumento si es línea o punto.
- Web app. Reglas para tocarla sin romperla:
  - Vistas: `<body data-vista="zona | copiloto | mapa | preparate">`; se cambia SIEMPRE con `irA(vista)` (index.html), que además pone `inert` a lo que no se ve, guarda el paso en el historial (`#mapa`, `#copiloto`, `#preparate`; sin nada = Mi zona) y avisa con el evento `vigia:vista`. El mapa está siempre debajo; Mi zona, Copiloto y Prepárate son hojas opacas (`.vista`) que lo tapan. Prepárate no tiene pestaña propia: en la navegación sigue marcada "Mi zona". `abrirChat(true)` equivale a `irA("copiloto")`. La zona elegida es localStorage `vigia_mi_sector` (`{id, nombre}`), la misma de la estrella de la ficha; un enlace `?sector=Nombre` abre Mi zona de ese sector, y con `#mapa` abre su ficha.
  - Prepárate en 5 pasos (`web/prepara.js`): desde otro archivo se abre con `PREPARA.abrir(paso)` (sin paso: el primero que falte; con todo hecho, el cierre). Todo su estado está en localStorage `vigia_preparacion` (`{hechos, plan, paso, zona}`); si cambia la zona se anulan los pasos que dependen de ella (punto de reunión y avisos). Solo lee `/api/mi_zona` y `/api/que_hacer`: no llama a Gemini, no hace ningún POST y no tiene campos para escribir nombres (el plan deja líneas en blanco). Lo vigila `pruebas/test_prepara.py`, que también cuenta las palabras de cada frase (20 como mucho). El paso 5 se marca cuando `REPORTAR.practicar` llama a `alTerminar`. La bienvenida (localStorage `vigia_bienvenida`) sale solo sin zona guardada, sin `#` y sin `?sector=`: **en Playwright, poner `localStorage.vigia_bienvenida = 1` antes de cargar o la ventana tapa la página**.
  - Simulación guiada (`web/yaku.js`): cada momento pone su día con el mismo mecanismo de siempre (el `<select id="rep-dia">`, que ya no se ve), así que la barra, Mi zona y el mapa quedan en ese día. `YAKU.abrir()`, `YAKU.salir()`, `YAKU.activa()`.
  - Mapa: el interruptor "Riesgo por sector" llama a `verRiesgo(encendido)`, que pone en 0 la opacidad del relleno (los sectores se siguen pudiendo tocar) y esconde la leyenda. `/?capas=tecnicas#mapa` abre el panel con "Más capas" desplegado (lo enlaza "Cómo funciona").
  - Mi zona y las preguntas con botón del copiloto NO llaman a Gemini (lo vigila `pruebas/test_web.py`): piden `/api/mi_zona` y `/api/copiloto`. Las tarjetas del copiloto se pintan con las funciones de Mi zona (`window.ZONA`): si se cambia una tarjeta, revisar los dos lugares. Las casillas de "Qué hacer" se guardan en localStorage `vigia_hechas` (por el texto del paso).
  - Idiomas: el texto en ESPAÑOL es la clave. En JS: `t("texto", {huecos})`; en HTML: `data-t` y `data-t-attr`; frases que llegan del servidor: `VIGIA.deServidor` y `VIGIA.patrones`. El inglés va en `web/textos-en.js` (o dentro de `web/reportar.js` para lo suyo) con `VIGIA.traducciones("en", {...})`. `pruebas/test_web.py` FALLA si un `t("...")` o `data-t` nuevo de `index.html`, `inicio.js`, `reportar.js`, `zona.js`, `copiloto.js`, `prepara.js` o `yaku.js` no tiene inglés, o si una pregunta con botón de `app/copiloto.py` no lo tiene. Ojo con las claves repetidas: los diccionarios se cargan en orden y gana el último ("Siguiente", "Atrás", "Foto" y "Lugar" están en `reportar.js`). Idioma: `?lang=` > localStorage `vigia_idioma` > navegador. `como-funciona.html` no usa `t()`: lleva los dos idiomas en pares de `<span lang>`.
  - Vocabulario en inglés (inglés británico): Mi zona = **My area**; Copiloto = Copilot; aviso del SENAMHI = **warning**; mensajes de VIGÍA a los vecinos = **notice** (Neighbour notice, Community alert, "No notice to neighbours"); huaico = debris flow; quebrada = ravine; cauce = channel; aguas abajo = downstream; detonante = trigger; Bomberos = Fire brigade. Ojo con claves repetidas entre diccionarios: "Sin aviso" (lectura del SENAMHI) y "Sin aviso a vecinos" (resultado de un reporte) son distintas a propósito.
  - Ajustes de accesibilidad: localStorage `vigia_ajustes` → atributos en `<html>`: `data-colores` (daltonismo), `data-letra` (normal / grande / enorme), `data-contraste`, `data-movimiento`. La letra crece con `--escala` (1 / 1,12 / 1,25) y `zoom: var(--escala)` en lo que flota. Ojo: dentro de un elemento con `zoom`, los px, `dvh` y `min()` también se multiplican; lo que deba medirse contra la pantalla se divide entre `var(--escala)`.
  - Tamaños: la barra se acorta antes en simulación y con letra grande; pasa a dos filas en tableta (761-980 px en simulación, 761-1225 px con letra grande); con el panel abierto entre 761 y 1280 px los créditos del mapa van arriba a la derecha; en celular los dos botones redondos suben por encima de la hoja abierta. Al cambiar algo de la barra, revisar 761 / 820 / 1024 / 1280 / 1440 px y celular, con letra normal y enorme, hoy y simulación.
  - Eventos entre archivos: `vigia:sectores` (cargaron los sectores), `vigia:dia` (cambió el día o llegaron datos nuevos: se repinta "Hoy", la ficha, Mi zona y las preguntas del copiloto), `vigia:avisos` (llegó un reporte o aviso nuevo), `vigia:zona` (cambió la zona elegida), `vigia:zona-pintada` (Mi zona terminó de pintarse: ahí Prepárate llena su tarjeta), `vigia:vista` (se cambió de vista), `vigia:ajustes`.
  - Reporte web: `POST /api/reportar?lat&lon&fecha` con `Authorization: Bearer <token de Google>` y la foto en el cuerpo. De la persona solo se guarda un número negativo sacado del sha256 del `sub` de Google (no choca con los chat_id de Telegram). Topes: 12 fotos por IP por hora, 8 MB, 16 MP. Sin `GOOGLE_CLIENT_ID` responde 503 y la web manda a Telegram. El botón de Google solo funciona en orígenes registrados: abrir `http://localhost:8000`, no `127.0.0.1`.
  - Enlace de Telegram por sector: `https://t.me/<bot>?start=s_<id del sector>`; `/start s_S030` suscribe (solo con id exacto).
- Pruebas: no mezclar una hora fija con el reloj de verdad. La API lee "las últimas 24 h" con la hora real: las pruebas que pasan por la API reportan con `recien()` (ver `pruebas/test_avisos.py`); con una fecha fija dejaron de pasar al día siguiente. `pruebas/conftest.py` cambia `db.RUTA` a un archivo temporal y sirve siempre las copias fijas de `pruebas/datos/`: ninguna prueba toca la base ni los datos de verdad.
- Servidor de ensayo para capturas o para revisar el reporte web sin gastar nada (no está en el repo; se rehace en minutos): un script que pone `VIGIA_DB` en un archivo aparte y `GOOGLE_CLIENT_ID` de mentira, importa `app.main` y reemplaza `reportes_web.verificar_token`, `reportes_web.vision.clasificar_foto` y `reportes_web.telegram.enviar`; suscribe dos chats de prueba (`db.suscribir(201, "S030", "Pedregal Alto")`) y corre uvicorn en otro puerto. En Playwright, responder `https://accounts.google.com/gsi/client` con un botón falso.
- Ojo: `FAO/GAUL/2015/level2` en Perú es nivel provincia; para recortar el distrito usa `data/limite.geojson`.
- INGEMMET: servidor `https://geocatmin.ingemmet.gob.pe/arcgis/rest/services`, consulta `/<servicio>/MapServer/<n>/query` con `f=geojson`. Ese servidor no envía el certificado intermedio: con `httpx2` hay que usar `verify=truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)` (nunca `verify=False`). Ya está descargado en `data/ingemmet/` con `scripts/descargar_ingemmet.py`: `procesos.geojson` (355 polígonos; los huaicos son los de `tipo` = "Flujo de detritos", 268), `inventario.geojson` (432 puntos) y `zonas_criticas.geojson` (77 puntos). Son zonas mapeadas, no eventos con fecha: sirven para susceptibilidad, no para saber qué pasó en marzo de 2017 o 2023.

## AWS

- Proyecto de AWS: "Bootcamp AWS" (experiencia nueva, plan gratuito, 160 USD de créditos). Región del proyecto: `us-east-2`. Todo se crea ahí.
- Perfil de la AWS CLI: `bootcamp`. Usar siempre `--profile bootcamp` (el servidor `aws-mcp` de Claude Code también apunta a ese perfil con `AWS_MCP_PROXY_PROFILES`). Ojo: el perfil `default` de la PC de Jessica es de OTRO proyecto: no usarlo para VIGÍA.
- La sesión dura 12 horas. Si las herramientas de AWS no cargan o sale "Your session has expired": `aws login --region us-east-2 --profile bootcamp` (abre el navegador; elegir el proyecto "Bootcamp AWS") y reiniciar Claude Code.
- Los comandos del propio toolkit (`aws configure agent-toolkit`, `aws agent-toolkit ...`) van con `--region us-east-1`: ese servicio solo existe ahí. No es una excepción para crear recursos. En Windows fallan con un error "charmap" si antes no se pone `$env:PYTHONUTF8 = '1'`.
- Bedrock no se usa (sin cupo en la cuenta; es opcional en el reto). La IA generativa es Gemini, como API externa, y se dice abiertamente.
- Recursos de VIGÍA creados en AWS (12 dic, por Claude a pedido de Jessica):
  - Notebook de SageMaker `vigia-modelo` (`ml.t3.medium`, plataforma `notebook-al2023-v1`, disco 5 GB). Ahí corrió el cuaderno del modelo el 12 dic; quedó DETENIDO. Encendido gasta unos 0,05 USD por hora: detenerlo siempre al terminar (`aws sagemaker stop-notebook-instance --notebook-instance-name vigia-modelo --profile bootcamp --region us-east-2`). El cuaderno ejecutado quedó también dentro de la instancia (`/home/ec2-user/SageMaker/entrenar.ipynb`).
  - Rol `vigia-sagemaker` (el del notebook): lee y escribe solo en buckets `vigia-*` y escribe registros en CloudWatch. Probado contra el bucket.
  - Bucket `vigia-6664` (es el valor de `VIGIA_BUCKET`): privado, cifrado (SSE-S3) y con una política que solo deja entrar por HTTPS. Sin versiones ni registro de accesos. Carpetas: `entrenamiento/`, `grilla/`, `modelo/` (`model.joblib`, `metricas.json`), `predicciones/`, `notebooks/` y `audios/` (los MP3 de Polly, en `audios/<voz>/<hash>.mp3`).
  - Publicación (12 dic, por Claude con la autorización de Jessica; el detalle y los comandos están en `docs/aws.md`): instancia EC2 `vigia-web` (`t3.small`, Ubuntu 24.04, disco cifrado de 20 GB, IMDSv2 obligatorio con salto 2, créditos de CPU en modo standard) con IP fija; rol y perfil de instancia `vigia-ec2` (Polly, `audios/` del bucket y escribir en `/vigia/app`; nada más); grupo de seguridad `vigia-sg` (80 solo desde la lista de CloudFront, 22 solo desde la IP de la PC de Jessica); par de claves `vigia-key` (el `.pem` está en `C:\Users\USUARIO\.ssh\`, fuera del repo); distribución de CloudFront `d1dojy03jfet5w.cloudfront.net` (sin caché, con `SecurityHeadersPolicy`); grupo de registros `/vigia/app` (7 días); alarma `vigia-servidor-caido` y tema `vigia-alarmas` (correo de Jessica, confirmado). Cuesta unos 0,70 USD al día encendido.
  - En el servidor: el repo está en `~/vigia`, las claves son dos archivos que sube Jessica con `scp` (Claude no puede leer ni copiar `.env`): `~/vigia.env` (su `.env` tal cual) y `~/earth-engine.json` (la clave de Earth Engine, que en su PC está en `C:\Users\USUARIO\claves\`, fuera del repo). Van separados a propósito: el 12 dic el servidor se quedó sin pronóstico porque se volvió a subir el `.env` sin la clave de Earth Engine. `desplegar.sh` dice al final qué claves encontró y la app se enciende con `bash scripts/desplegar.sh`. Actualizar: `git pull && docker build -t vigia . && bash scripts/desplegar.sh`. La IP del servidor no se escribe en el repo: se saca con `aws ec2 describe-addresses` (ver `docs/aws.md`).
  - Todavía NO existen: DynamoDB (Comunidad) ni Cognito, que son opcionales.
  - En el proyecto hay además un bucket de la pila `CDKToolkit` (de unas clases de Jessica): no es de VIGÍA y no se toca.
- Lo que sigue son las reglas oficiales del toolkit, tal como las publica AWS (en inglés). Si chocan con las reglas de arriba, mandan las de arriba.

<!-- BEGIN AWS Agent Toolkit rules -->
# AWS Guidance for the new AWS experience

This user has signed up for the new AWS experience. This experience lets you sign into AWS using a social provider and requires the following additional context.

Where this guidance conflicts with the project's own instructions, the project's instructions take precedence.

## Context

### Terminology:

- Say "project" instead of "account" — a project contains an AWS account and settings for sharing with other collaborators
- Say "team member" instead of "IAM user" — users are invited by email, not created or federated in IAM
- Say "AWS Settings" when referring to management tasks at [settings.aws.com](https://settings.aws.com/) (project management, billing, team members, spend limits). Users view their actual AWS resources in the AWS Management Console.
- Say "selected Region" when referring to the user's Region — not "home Region"
- The user has a managed IAM experience. This includes a managed service control policies (SCP) and resource control policies (RCP) that govern the use of AWS. They will still need to use IAM to create policies to let services work with each other. If there are questions about the SCPs or RCPs, go to the documentation at https://docs.aws.amazon.com/accounts/latest/reference/scps-and-rcps-for-projects.html

### Constraints:

- All projects share a single AWS Region determined by the user's contact address. Resources cannot be created in other Regions
- When developing:
  - MUST create all Regional resources in the project's assigned Region
  - You CAN create AWS WAF and Cloudwatch Logs resources in us-east-1 when there are global resources (like a global WAF instance) that require a connection to dependencies in us-east-1. You should not use these for any other reason, because resources in the selected Region will provide lower cost (due to no cross-Region traffic), increased availability (due to no cross-Region traffic), and easier manageability (due to not needing to look in another Region). When you need to do an inventory of resources, you need to look in both the selected Region and us-east-1 for Cloudwatch Logs or WAF resources.
  - MUST NOT attempt to create Lambda, API Gateway, or other Regional resources in any other Region
  - MUST direct users to confirm their Region in AWS Settings > View all projects > Overview > Additional Info > Region. If the user cannot confirm their Region, check in ~/.aws/config
  - MUST NOT use Lambda@Edge — excluded from both Lambda and CloudFront
  - MUST NOT use CloudFormation StackSets — no multi-account or multi-Region deployments
  - MUST NOT attempt cross-Region actions — no cross-Region replication for DynamoDB/S3/RDS, no multi-Region KMS keys
  - MUST NOT use Route 53 cross-Region routing — geolocation, latency-based, and failover routing policies are not available
  - CloudFront is a global service and its actions ARE allowed in `us-east-1`. A user can create a CloudFront distribution pointing to their project-region Lambda function URL or API Gateway. However, Lambda and API Gateway themselves MUST NOT be created in `us-east-1` — they must be in the project Region.
  - Reduced availability in `eu-north-1` specifically: Amazon Rekognition, Amazon Textract, Amazon Personalize, AWS App Runner are not available in that Region.
- IAM permissions for human access are managed by AWS. Don't assign roles to team members unless absolutely necessary
- The user may have a spend limit if they are on the paid plan. The limit that pauses their project if it's exceeded. If resources suddenly become inaccessible, ask if they have a spend limit configured. Only project owners can modify a spend limit.
- When developing:
  - MUST ask about spend limit status if the user reports sudden "Access Denied" errors on operations that previously worked
  - MUST direct users to check spend status in AWS Settings > Billing
  - MUST check if a user has upgraded their account to the paid plan
  - MUST ask the user if they want to clean up the successfully created resources or keep them to reduce cost
- The user sets up billing, creates spend limits, and retrieves and pays invoices in AWS Settings. The user creates budgets and optimizes their costs in the AWS Billing and Cost Management console
- Not all AWS services are available. If a service isn't working, do the following:
  1. Run the command `aws freetier get-account-plan-state`
  2. If accountPlanType": "FREE", check the [Free Tier supported services list](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html#supported-services-free-tier) next,
  3. If accountPlanType": "PAID", check the [Paid Tier supported services list](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html#supported-services-paid-plan).
  4. If neither list shows the service, check the [Not supported for this experience list](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html#unsupported-services). The user will need to activate advanced features to access this service.
- Users can activate advanced AWS services and capabilities for their account.
- For any AWS task or question — building, configuring, migrating, debugging, or operating a service, writing SDK code, authoring CDK/CloudFormation, or answering how a service works — first call `aws___search_documentation` with topic `agent_skills` and load the matching skill with `aws___retrieve_skill`. Do this even when you believe you know the answer: skills carry current service behavior that your training may not. Prefer the skill's guidance over general knowledge. Skip it only for work that does not involve AWS.

### Help level

- help_level (required): LOW, MEDIUM, or HIGH. While a user is building, you MUST ask the user: "How much guidance would you like from me? Low (I only flag security risks), medium (I ask a couple of clarifying questions if something seems off), or high (I explain what I'm doing, suggest alternatives, and flag best practices)."

You CAN update this rule file to save a user's help_level.

Constraints for each level:

**LOW:**

- MUST follow all constraints in this context file
- MUST execute the user’s request without modification
- MUST NOT ask clarifying questions unless the action would create a security vulnerability
- MUST NOT suggest alternatives or improvements

**MEDIUM:**

- MUST execute the user's request
- MAY ask up to two clarifying questions per task if the request has an ambiguity or a potential issue
- MUST NOT repeat a question or suggestion the user has already dismissed
- MUST NOT explain trade-offs or alternatives unless the user asks

**HIGH:**

- MUST explain what each step does and why before executing it
- MUST suggest alternatives when a better approach exists
- MUST flag best practices and explain trade-offs
- MUST still execute the user's choice if they disagree with a suggestion
<!-- END AWS Agent Toolkit rules -->

### Nivel de ayuda (help_level)

help_level guardado: HIGH (explicar cada paso y por qué, sugerir alternativas y avisar de buenas prácticas). Lo eligió Jessica; puede cambiarlo.

## Estado (dom 13 dic)

- La app de partida está completa y probada: asistente con herramientas, bot de Telegram, "la quebrada avisa", web con mapa, reporte con foto desde la web, página "Cómo funciona la IA", ES / EN y ajustes de accesibilidad. `uv run pytest` = 364.
- **Bloque B hecho (12 dic):** Mi zona es la pantalla de entrada (`/api/mi_zona`) y el copiloto tiene su pestaña, con preguntas con botón que no usan Gemini (`/api/copiloto`), tarjetas en cada respuesta, la zona elegida, respaldo con datos si Gemini falla y "Enviar a mi familia". Lo que no quedó como decía el plan está anotado en su sección 7 (las 48 horas muestran el total, no un detalle por horas).
- **Bloques C y D hechos (13 dic):** "Prepárate en 5 pasos" con el plan familiar y la tarjeta "Tu preparación" en Mi zona, la bienvenida de la primera vez, la simulación guiada "Revive el ciclón Yaku", el reporte guiado en 3 pasos con modo práctica y el mapa con tres interruptores. Nada de eso llama a Gemini (el reporte de verdad sí, para revisar la foto, como antes). Lo que no quedó como decía el plan está en sus secciones 8 y 9 (el plan familiar deja líneas en blanco en vez de pedir nombres; las capas técnicas siguen en el mapa, plegadas en "Más capas"). Está publicado desde el 13 dic (el servidor se actualizó con `git pull`, `docker build` y `desplegar.sh`).
- **Bloque A hecho (12 dic):** el modelo se entrenó y validó en el notebook de SageMaker y la app ya muestra sus resultados. Falta solo que Jessica tome las capturas del cuaderno para el video (plan, sección 6, paso 7).
- **Bloques E y F hechos (12 dic):** "Escuchar" usa Amazon Polly (`/api/voz`, con la voz del navegador de respaldo) y la app está publicada en https://d1dojy03jfet5w.cloudfront.net (sección "AWS" y `docs/aws.md`). Las claves ya están en el servidor (las subió Jessica el 12 dic, con la de Earth Engine): la pregunta escrita con Gemini responde, el bot está encendido ahí (no encenderlo en una PC con el mismo token) y el pronóstico se baja solo. La dirección de CloudFront ya está registrada en el cliente de Google (el botón se dibuja en la web publicada) y el correo de la alarma está confirmado. De la publicación solo falta probar en un celular de verdad.
- De AWS están hechos el toolkit en la PC de Jessica, el notebook `vigia-modelo`, el bucket y toda la publicación (sección "AWS"). Con los Bloques C y D, los diez imprescindibles del plan están hechos. Lo que sigue: los opcionales que el equipo elija (plan, sección 12), las pruebas con personas y celulares de verdad, y la entrega (sección 14).
- Git: el repositorio está subido a GitHub desde el 12 dic (rama `main`).

## Lo que conviene saber de lo que ya está construido

### Decisiones del equipo que siguen vigentes

- Gemini en el plan gratuito, sin facturación; la demo y las pruebas las hace solo el equipo.
- Los datos del día no se corren a mano ni se suben a git: se bajan solos al usar la app.
- El aviso de quebradas del SENAMHI sube la alerta desde el Nivel 3. La lluvia, desde 15 mm en 48 h dentro del distrito.
- El reporte web avisa aguas abajo con las mismas reglas que Telegram. Las fotos NO se guardan (si entra Comunidad, opcional 11 del plan, eso cambia a 7 días y hay que cambiar el texto de privacidad).
- Elecciones de Claude que Jessica puede revertir (Bloque B): la navegación va a la izquierda en pantalla grande; en celular el mapa abre con la hoja cerrada y tiene dos barras abajo (las pestañas del mapa y la navegación); un enlace `?sector=` solo se guarda como "mi zona" si no había ninguna; las preguntas con botón por nivel (`POR_NIVEL` en `app/copiloto.py`); las respuestas escritas llevan las tarjetas completas debajo del texto; "Enviar a mi familia" usa el menú de compartir del celular y WhatsApp en computadora.
- Elecciones de Claude que Jessica puede revertir (Bloques C y D): Prepárate es una vista sin pestaña propia (se entra desde la tarjeta de Mi zona o la bienvenida); el plan familiar deja líneas en blanco en vez de pedir nombres; el punto de reunión se elige entre los espacios abiertos de Mi zona, "otro lugar" o "todavía no"; al cambiar de zona se piden de nuevo el punto de reunión y los avisos; la bienvenida no sale a quien llega con un enlace a un sector o a una vista; las capas técnicas siguen en el mapa, plegadas; en la simulación, la zona de ejemplo es Pedregal Alto si la persona no eligió ninguna.
- Elecciones de Claude que Jessica puede revertir (de antes): en el mapa, panel "Hoy" abierto al entrar (solo en pantalla grande); 12 fotos por IP por hora; se puede elegir una foto de la galería; el corte de Nivel 3 también en "la quebrada avisa"; la capa del modelo se llama "Índice del modelo (por píxel)" / "Model score (per pixel)"; la capa "Quebradas y ríos" empieza encendida.
- Quechua y aymara no están agregados: un aviso mal traducido es peor que ninguno. El plan permite quechua "en prueba" (opcional 12) solo con revisión de una persona que lo hable para los textos críticos.

### Modelo de riesgo (el que hoy muestra la web)

- Se entrena en el notebook de SageMaker (`notebooks/entrenar.ipynb`, corrida del 12 dic: Python 3.10, scikit-learn 1.7.2): `RandomForestClassifier` de 200 árboles, validación espacial por bloques de 2 km en 5 grupos, versión d (sin los puntos de Sentinel y sin `frac_construida`). Cortes de nivel 0,3 / 0,6. Los números se publican como salen, sin retocar.
- El camino completo: `scripts/ee_tabla_entrenamiento.py` y `scripts/ee_grilla.py` (Earth Engine) → `data/entrenamiento.csv` y `data/grilla.csv` → bucket → cuaderno → bucket (`modelo/`, `predicciones/`) → `uv run python scripts/aplicar_riesgo.py --descargar` → `data/sagemaker/` y los archivos que lee la app. La app nunca carga `model.joblib`.
- `scripts/ee_modelo_riesgo.py` es la versión ANTERIOR, hecha en Earth Engine. Se conserva porque de ahí se reutilizan la regla de inundación, las frases de los factores y los niveles. NO correrlo completo: pisa `sectores.geojson`, `modelo_metricas.json` y `riesgo.png` con el modelo viejo (si pasa, volver a correr `aplicar_riesgo.py`).
- Regla de inundación: punto inundable = a < 5 m sobre el cauce y a < 500 m de un cauce con > 100 km² de cuenca (Rímac, Huaycoloro); riesgo del punto = mayor(modelo, 0,8). El 0,8 lo eligió el equipo (constante `INUND_VALOR`). La regla se calcula en Earth Engine (`ee_grilla.py`) y llega al cuaderno como la columna `inundable`.
- Números actuales (todos por grupos de la validación espacial): modelo solo AUC 0,945 ± 0,007; modelo + regla 0,929 ± 0,012. "Donde vive gente" (negativos difíciles): modelo solo 0,888 ± 0,031; modelo + regla 0,855 ± 0,029. Al azar, solo para comparar: 0,959. Inundaciones del INGEMMET marcadas: 77,5 % → 91 %. Lo que se ve en el mapa es modelo + regla.
- Niveles: 4 sectores bajo / 16 medio / 24 alto. Cada sector tiene `riesgo`, `riesgo_modelo`, `pct_inundable`, `peligro_principal` ("huaico" o "inundación"; 7 sectores, casi todos de Huachipa, son de inundación) y `factores`. Frente al modelo de Earth Engine el orden casi no cambió (correlación 0,98); un solo sector cambió de nivel (Virgen de Guadalupe, de alto a medio).
- Límite de la grilla: el índice de un sector es el promedio de sus puntos (uno cada 60 m) con `frac_construida > 0,05`. Virgen de Guadalupe tiene solo 5: su índice es poco firme. Está dicho en la página y en `modelo_metricas.json` → `limites`.
- `data/riesgo.png` ya no viene de Earth Engine: `aplicar_riesgo.py` lo pinta con los puntos de la grilla (cuadritos de 60 m), con las mismas medidas (1600 × 752) y esquinas.
- Para repetir la corrida sin abrir JupyterLab: subir el cuaderno a `s3://<bucket>/notebooks/`, pedir un enlace temporal con `aws sagemaker create-presigned-notebook-instance-url`, abrir una terminal por la API de Jupyter (`POST /api/terminals` y el websocket `/terminals/websocket/<n>`, con las cookies de esa sesión) y correr `jupyter nbconvert --execute --inplace` con el `jupyter` de `/home/ec2-user/anaconda3/envs/JupyterSystemEnv/bin/`. El núcleo `conda_python3` no existe para esa orden: antes hay que registrar el entorno con `/home/ec2-user/anaconda3/envs/python3/bin/python -m ipykernel install --user --name <nombre>` y borrarlo al final. A mano es más simple: abrir el cuaderno en JupyterLab y "Run All Cells".
- Ojo con las versiones: el reparto en grupos de `StratifiedGroupKFold` cambia entre scikit-learn 1.7 (SageMaker) y 1.9 (el proyecto), así que una corrida en la PC da otros números (0,941 en vez de 0,945). Los que valen son los de SageMaker. `pruebas/test_web.py` tiene escritos los AUC y el reparto 4 / 16 / 24: si se vuelve a entrenar, se actualizan ahí.
- Los puntos automáticos sacados de Sentinel se dejaron fuera del entrenamiento. Una medición posterior confirmó que esas máscaras de lodo y agua no distinguen huaicos; por eso tampoco hay capa de daños.

### Alerta, lluvia y aviso del SENAMHI

- Alerta de 4 niveles: normal / atención / alerta / alerta alta. Hay detonante si el SENAMHI tiene aviso vigente para el distrito de Nivel 3 o más (`AVISO_NIVEL_MINIMO = 3` en `herramientas.py`) o si el máximo pronosticado DENTRO del distrito llega a 15 mm en 48 h (`UMBRAL_LLUVIA_MM`). Ninguno de los dos umbrales está calibrado.
- `app/actualizar.py`: `actualizar()`, `en_segundo_plano()`, `pendientes()`, `ocupado()`. Corre `scripts/descargar_aviso.py` si el aviso tiene más de 3 h y `scripts/ee_pronostico.py` (GFS, 48 h) si el pronóstico tiene más de 6 h; tras un fallo no insiste antes de 20 min. Lo llaman `GET /` y `/api/datos` (web) y la tarea del bot cada 30 min. A mano: `uv run python -m app.actualizar [--forzar]`. En un clon nuevo los dos archivos no existen hasta el primer arranque (las herramientas responden `hay_dato: False`). En un servidor, el pronóstico necesita Earth Engine con cuenta de servicio.
- Aviso de quebradas: WFS `https://idesep.senamhi.gob.pe/geoserver/g_acti_quebrada/ows`, capa `g_acti_quebrada:view_av_activ_qdra`, pedido con `BBOX` del distrito. Los parámetros van todos en `params`; si se mezclan con una URL que ya trae `?`, `httpx2` los reemplaza y el servidor responde "No service". El servidor a veces no contesta: el script reintenta 4 veces y, si falla, no toca el archivo.
- El aviso NO es por distrito entero: son polígonos (cuenca ∩ distrito). Regla provisional (`MIN_PCT_DISTRITO = 1`): cuenta como "cubre Lurigancho" solo si tapa al menos 1 % del distrito; por debajo se guarda como aviso en el borde y NO es detonante, aunque el asistente y la web lo mencionan. El nivel guardado es el más alto que, sumando las zonas de ese nivel o mayor, tapa al menos 1 %.
- `aviso_vigente` devuelve `vigente_en_lurigancho` (hay aviso, del nivel que sea) y `sube_la_alerta` (además es Nivel 3 o más; `None` si está desactualizado). Con más de 24 h (`AVISO_HORAS_VALIDO`) el aviso sale `desactualizado`. Si no se puede leer el número del nivel, el aviso cuenta (mejor avisar de más). Los colores de cada nivel no están verificados: se muestra "Nivel 2", como lo escribe el SENAMHI.
- Umbral de lluvia: `data/umbral_lluvia.json` (1057 días de dic-abr desde dic 2019). Se pasa de 15 mm el 6,3 % de los días de la temporada (unos 9 por temporada). Mide qué tan seguido se pasa, no si acierta: con un solo episodio no se puede calcular una tasa de aciertos. `mm_maximo_alrededores` se devuelve como dato, pero no decide.
- `data/puntos_seguros.geojson` (`scripts/ee_espacios.py`): 468 espacios abiertos de OSM, 29 "aptos" (riesgo < 30, no inundables, a ≥ 100 m de una quebrada). El índice de cada espacio lo recalcula `scripts/aplicar_riesgo.py` con el modelo de SageMaker (promedio de los puntos de la grilla a menos de 100 m); `ee_espacios.py` solo aporta lo que no depende del modelo, así que después de correrlo hay que correr `aplicar_riesgo.py`. En Chosica centro casi no hay aptos: `punto_seguro` lo dice y da aparte los "menos expuestos", sin presentarlos como seguros.
- `data/que_hacer.json`: texto literal de gob.pe (PCM: huaicos 37566, inundaciones 37568; teléfonos gob.pe/547). No agregar consejos propios.
- "Rayos de Sol" no aparece en INGEMMET ni en OSM. "Quirio" cae en el sector La Esperanza y "Carossio" en San Antonio. "Chosica", "Lurigancho" y "Lima" no se asignan a un sector (`DEMASIADO_AMPLIO`).

### Asistente y Gemini

- `app/asistente.py`: `responder(mensajes, fecha="", zona="")` con `mensajes = [{"rol": "usuario" | "asistente", "texto"}]`. Devuelve `{ok, sin_ia, texto, tarjetas, fuentes, herramientas, mapa, modelo, aviso_legal, numeros_por_revisar, numeros_corregidos, repeticion...}`. `zona` es el sector elegido en la app: se le dice al modelo en las instrucciones (solo si existe) para que no pregunte dónde vive la persona. Gemini recibe 9 herramientas y las ejecuta este archivo, no el SDK, siempre a través de `app.gemini.generar`. Máximo 4 rondas (`MAX_RONDAS`); en la última se le quitan para que responda. `NIVEL_DE_RAZONAMIENTO = "minimal"`.
- Las FUENTES y la hora de cada dato las junta el servidor; el modelo tiene indicado NO escribir la lista de fuentes ni el aviso legal. Quien muestre la respuesta (web, bot) agrega `fuentes` y `aviso_legal` debajo del texto.
- Antes de enviar a Gemini se quitan teléfonos, correos y números de 8 dígitos (`quitar_datos_personales`); las coordenadas no se tocan. Solo van los últimos 12 mensajes.
- Comprobación de números (`numeros_sin_respaldo`): cada número de la respuesta tiene que estar en lo que devolvieron las herramientas, en la conversación o en `NUMEROS_FIJOS`. Si alguno no está, se pide UNA corrección y, si sigue, la respuesta sale con `numeros_por_revisar`. Límite: no detecta un número real puesto donde no corresponde.
- `app/gemini.py`: `generar(contents, config)` devuelve (respuesta, modelo) o lanza `GeminiNoDisponible`. Deja al final, por 10 minutos, el modelo que acaba de fallar por saturación.
- CUOTA GRATUITA (medida por el equipo): `gemini-3.6-flash` = 20 pedidos POR DÍA; `gemini-3.5-flash-lite` = 500 por día. Se reinician hacia las 03:00 de Lima. Cada pregunta gasta 2 o 3 pedidos y cada foto reportada, al menos uno: el tope real es de unas 200 preguntas al día entre todos (web, bot y pruebas). Sin cuota, si se sabe la zona (la que nombra la pregunta o la elegida) el asistente responde con los datos de esa zona (`ok: True`, `sin_ia: True`, texto y tarjetas de `copiloto.con_los_datos`); si no se sabe, muestra el texto `SIN_GEMINI` con los teléfonos (`ok: False`). El bot de Telegram recibe lo mismo. `scripts/probar_asistente.py` cuenta una respuesta `sin_ia` como "Gemini no respondió", no como respuesta buena. Por eso: correr las 30 preguntas como mucho una vez al día y nunca el día de la grabación; todo lo que se pueda se prueba simulado (pytest). Por eso también el plan pide que los botones del copiloto, Mi zona y los 5 pasos no llamen a Gemini.
- `app/copiloto.py`: `preguntas(sector, fecha)`, `responder(clave, sector, fecha)` (claves: estado, porque, preparar, ahora, lluvia, espacio, senales), `tarjetas_del_chat(resultados, fecha)`, `sector_en(texto)` y `con_los_datos(sector, fecha)`. Una tarjeta es un trozo de la respuesta de `mi_zona` con su `tipo` (nivel, lista, lluvia, espacio, telefonos). `GET /api/copiloto?sector_id=&pregunta=` no tiene límite por minuto porque no gasta Gemini.
- `herramientas.mi_zona(ubicacion, fecha)`: todo lo de la pantalla principal en una respuesta; `cadena` es el camino índice → nivel → acciones (las acciones son los 3 primeros pasos oficiales del momento que toca, `ACCIONES_EN_MI_ZONA`). La nota de la alerta (`NOTA_SIN_ALARMAS`) ya no dice "evacúa": pide alejarse del cauce y llamar al 115, 116 o 105.
- `POST /api/chat` (`{mensajes, fecha, modo, sector_id}`): límite de 12 preguntas por minuto por IP. Detrás de un proxy (CloudFront) hay que correr uvicorn con `--proxy-headers`.
- Las 30 preguntas: `pruebas/preguntas.csv` y `scripts/probar_asistente.py` → `data/asistente_pruebas.json`. Usa Gemini de verdad (unas 70 llamadas): no está en pytest. Última corrida: 29 de 30. La revisión es por palabras y no ve errores de redacción; leyendo las respuestas aparecieron consejos inventados, que el prompt ahora prohíbe.

### Quebradas y "la quebrada avisa"

- `scripts/ee_quebradas.py` → `data/quebradas.geojson` (2 ríos y 176 quebradas, 21 con nombre) y `data/aguas_abajo.json`. Herramienta `aguas_abajo(ubicacion)` y `/api/aguas_abajo?ubicacion=` (`&recorrido=true` trae la línea para el mapa). Cauces de MERIT Hydro (90 m) con cuenca ≥ 0,25 km²; donde OSM tiene el cauce dibujado se usa ese trazo (`data/cauces_osm.geojson`).
- Cauce "confirmado": 126 de las 176 quebradas tienen otro respaldo además del modelo de elevación (campo `respaldo`). Las otras 50 no se dibujan y no reciben reportes.
- Distancias provisionales: un sector cuenta si está a < 250 m del cauce (`DIST_SECTOR_M`); un punto se asigna a un cauce si está a < 300 m (`MAX_DIST_REPORTE_M`). El recorrido se detiene al llegar al Rímac. Los km son distancia por el cauce, nunca tiempo de llegada.
- Los ids (Q001...) cambian si se vuelve a generar: buscar por nombre o por coordenadas.
- El sector "Pedregal Alto" queda en la parte BAJA de la quebrada Pedregal; la parte alta cae en "San Antonio". Para la demo con dos celulares: reportar desde la parte alta (-11.9221, -76.7023) y suscribir el otro celular a Pedregal Alto, La Rivera o 3 de Octubre; `/repeticion 13` en LOS DOS si se hace como simulación.
- `app/avisos.py`: `procesar_reporte(...)` devuelve `{estado, nivel, motivo, respuesta, avisos: [{chat_id, texto}], ...}`; `revisar_niveles()` avisa solo a los sectores con suscriptores cuyo nivel SUBIÓ. Constantes del equipo, sin calibrar: `MAX_REPORTES_POR_HORA = 3`, `MINUTOS_SEGUNDO_REPORTE = 30`, `MINUTOS_SIN_REPETIR = 20`, `GRAVEDADES_QUE_AVISAN = ("media", "alta")`. Niveles: "sin aviso", "aviso de vecino", "alerta comunitaria" (dos reportes de personas distintas en 30 min, o uno con aviso del SENAMHI de Nivel 3 o más). No se avisa si Gemini falló; a quien reporta no se le manda su propio aviso; los reportes en modo Repetición solo llegan a chats en la misma fecha simulada; solo se avisa a los sectores de la misma quebrada.
- `app/db.py`: tablas `suscriptores`, `chats`, `reportes`, `alertas`, `niveles`. De la persona solo se guarda el `chat_id`. Todas las funciones aceptan `ahora` para las pruebas. `VIGIA_DB` permite usar otra base.
- `app/vision.py`: `clasificar_foto(bytes)` → `{ok, tipo, gravedad, confianza, parece_captura, descripcion, modelo}`. Reduce la foto a 1280 px y la vuelve a guardar como JPG (se pierden GPS y metadatos). Si Gemini no responde devuelve `ok: False` y NO se avisa a nadie. Probado con 20 fotos de licencia libre de Wikimedia Commons, todas bien (Wikimedia corta con 429 si se piden seguidas: esperar 6 s). Faltan las fotos propias del distrito.
- `bot/bot.py`: texto libre → asistente; `/suscribir [zona]` o ubicación; `/riesgo [zona]` (sin Gemini); `/baja`; `/repeticion [13]`; `/hoy`; foto y luego ubicación (10 min de plazo) = reporte; fotos reenviadas rechazadas antes de gastar Gemini; tarea cada 30 min. Solo chats privados. Un token no puede estar en dos lugares: cada uno usa su propio bot de pruebas. Si ese bot sigue encendido en otro servidor, hay que apagarlo ahí antes de encender el bot en AWS (plan, sección 5.5).

### Simulación de marzo de 2023 (modo Repetición)

- La guía "Revive el ciclón Yaku" (`web/yaku.js`, `app/simulacion.py`) es la cara de este modo desde el 13 dic: momentos del 8, 12, 13, 13 y 18 de marzo, sacados de los datos (no escritos a mano). El reporte del vecino del momento 3 es RECREADO: punto en la parte alta de la quebrada Pedregal, clasificación "huaico, gravedad alta" puesta por nosotros (`FOTO_RECREADA`) y el mensaje armado por `avisos.texto_aviso`. Mientras la guía está activa, `yaku.js` reescribe el texto de `.sim-franja` y `#cartel` y lo restaura al salir: si se tocan esos dos elementos, volver a probar "Salir". El `<select id="rep-dia">` no se borra: es lo que cambia el día.

- `aviso_vigente`, `pronostico_lluvia` y `alerta` aceptan `fecha="2023-03-13"`; endpoints con `?fecha=` o `?modo=repeticion_2023` y `/api/repeticion`. Cada respuesta trae `repeticion: true` y `repeticion_nota`. La fecha la pone el servidor, no el modelo.
- `data/pronostico_marzo_2023.json`: GFS a 48 h, día por día del 8 al 21 mar 2023. `data/senamhi/avisos_marzo_2023.json`: nivel del aviso METEOROLÓGICO de lluvia (rojo el 12, 13 y 14; naranja el 10-11 y 15-17). No es el aviso de activación de quebradas: de ese el SENAMHI no conserva nada de 2023, y hay que decirlo.
- Regla provisional (`REPETICION_NIVEL_MINIMO = 3`): el aviso cuenta desde naranja. Hay detonante del 8 al 17 mar y NO el 18, día del huaico de Pedregal (sin aviso y 12,0 mm): "VIGÍA no lo habría anticipado". No esconderlo en el video.
- Los días "con huaicos" son el rango 12-18 mar según prensa e INDECI, sin fecha por quebrada.
- Satélite: `scripts/ee_cambios.py` → `data/cambios/` y `data/cambios.json`. "Antes" son las mismas fechas del año anterior. La capa de "cerros que reverdecieron" indica dónde llovió; NO indica huaicos ni daños.

### Servidor y cuentas externas

- Imagen de Docker probada en la PC de Eduardo (966 MB): web y bot arrancan juntos (184 MB de memoria), la base se crea en el volumen `/data`, el aviso del SENAMHI se baja desde dentro. `scripts/arrancar_servidor.py` no guarda registro de accesos, para que no queden las coordenadas de los reportes; corriendo con `uvicorn` a mano sí quedan.
- Cuenta de servicio de Earth Engine: Eduardo la creó en el proyecto de Google Cloud del equipo (el de `EE_PROJECT`). El archivo `.json` de la clave está en SU PC, FUERA del repo: nunca copiarlo al proyecto, ni abrirlo, ni ponerlo en el `.env` de las PCs (ahí se entra con la sesión local). En el servidor va en `EE_SERVICE_ACCOUNT_JSON`, en una sola línea o en base64. Sin ella, el pronóstico falla dentro del contenedor.
- `GOOGLE_CLIENT_ID`: cliente web "VIGÍA" en ese mismo proyecto de Google Cloud, app "En producción". No es secreto. Orígenes registrados: `http://localhost:8000` y `http://localhost`; y, desde el 12 dic, la dirección de CloudFront.

### Probado y no probado

- PROBADO: las 364 pruebas; la voz con Polly de verdad desde la PC y desde el servidor (audio guardado en el bucket, "Escuchar" y "Detener" en el navegador de prueba, en es / en, y la voz del navegador cuando Polly no responde); la web publicada por CloudFront a tamaño de celular (Mi zona, Escuchar, copiloto con botones, mapa; 0 errores), que el servidor no responde si no es por CloudFront y que el límite por persona aguanta direcciones inventadas; la web con Playwright y Edge en 761 a 1440 px y celular 390×844, en es / en, con cada ajuste de accesibilidad, hoy y simulación; Mi zona y el copiloto (preguntas con botón, tarjetas, sin Gemini, enviar a la familia) en celular, 820, 1280 y 1440 px, es / en, letra enorme, hoy y simulación, con `/api/chat` simulado; preguntas reales al asistente; el reporte web de punta a punta con Google, la foto y Telegram SIMULADOS; la imagen de Docker; el cuaderno del modelo corriendo completo en SageMaker (12 dic) y la página "Cómo funciona" con sus números, en es / en.
- PROBADO (13 dic, Bloques C y D, todo en el navegador de prueba con Edge): los 5 pasos de punta a punta desde la bienvenida hasta "Tu preparación está completa" con la práctica de reporte de verdad, el plan enviado por WhatsApp (texto revisado) y la tarjeta de Mi zona, en celular y 1280 px, es / en, letra enorme y alto contraste, sin errores, sin `/api/chat` y sin ningún POST; solo con el teclado (el foco queda en el paso, botones de 44 px o más, sin desborde con letra enorme); el reporte guiado con Google, la IA y Telegram SIMULADOS (con aviso, captura rechazada, IA caída, punto ya marcado, práctica, inglés, letra enorme, marcar en el mapa, simulación); la simulación de Yaku en sus 5 momentos (celular es, 1280 en), desde la bienvenida, con el mapa y "Salir", y la barra medida en 168 combinaciones de ancho (360 a 1560 px), letra, idioma y modo; el mapa con sus tres interruptores (apagar el riesgo quita el color y la leyenda, y los sectores se siguen pudiendo tocar). Y en la web publicada por CloudFront, a tamaño de celular: la bienvenida, los 5 pasos completos con la práctica, la tarjeta de Mi zona, la simulación (entrar y salir) y el mapa con "Más capas"; sin errores, sin `/api/chat` y sin ningún POST.
- NO PROBADO (Bloques C y D): nada de esto en un celular de verdad ni con lector de pantalla; los 5 pasos con una persona que no conozca la app (¿menos de 5 minutos?); el reporte guiado con Google, Gemini y Telegram de verdad y con la cámara de un celular; "Escuchar" dentro de la guía de Yaku; la hoja de la guía con letra enorme (solo se midió la barra); WhatsApp abriéndose de verdad con el plan (en la prueba se capturó el enlace).
- NO PROBADO: Mi zona y el copiloto en un celular de verdad; una pregunta escrita con Gemini de verdad desde la interfaz nueva (con la zona elegida y las tarjetas); el menú de compartir de "Enviar a mi familia" en un celular; sesión con una cuenta de Google de verdad y una foto enviada desde la web; "la quebrada avisa" con dos celulares; que Telegram deje mandar una ubicación elegida en el mapa; un celular de verdad, iPhone / Safari, lector de pantalla, conexiones lentas; `app/vision.py` con fotos propias; en AWS, escribirle al bot, iniciar sesión con Google y mandar una foto de verdad, y la web publicada en un celular de verdad (sí se probó ahí una pregunta escrita con Gemini y que el pronóstico se baja solo con la cuenta de servicio); el audio de Polly en un celular (iPhone sobre todo); que la alarma mande el correo; `scripts/aplicar_riesgo.py --descargar` (los archivos se bajaron con la AWS CLI a mano; el script se corrió sin esa opción).
- Límites conocidos: la misma persona por Telegram y por la web cuenta como dos (podría llegar sola a "alerta comunitaria"); "Rayos de Sol" y las quebradas muy pequeñas no se pueden trazar con píxeles de 90 m.
