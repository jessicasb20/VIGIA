# VIGÍA

**VIGÍA convierte la predicción de un modelo de riesgo de huaicos en una recomendación clara: qué tan en riesgo está tu zona esta noche y qué hacer.**

Funciona para Lurigancho-Chosica (Lima, Perú), desde la web y desde Telegram.

- **Demo en línea:** https://d1dojy03jfet5w.cloudfront.net (publicada en AWS el 12 dic).

> VIGÍA es un prototipo. No reemplaza las alertas oficiales del SENAMHI, del INDECI ni de la municipalidad. Emergencias en el Perú: 115 (Defensa Civil), 116 (Bomberos), 105 (Policía).

## Contenido

- [El problema](#el-problema)
- [Cómo funciona](#cómo-funciona)
- [Estado del proyecto](#estado-del-proyecto)
- [El modelo de riesgo](#el-modelo-de-riesgo)
- [Arquitectura](#arquitectura)
- [Privacidad y uso responsable](#privacidad-y-uso-responsable)
- [Cómo correrlo en tu PC](#cómo-correrlo-en-tu-pc)
- [Fuentes de datos y créditos](#fuentes-de-datos-y-créditos)
- [Equipo](#equipo)

## El problema

Lurigancho-Chosica está donde las quebradas secas bajan hacia el río Rímac. Casi todo el año no llevan agua; con las lluvias de verano, algunas se activan como huaicos. En marzo de 2023, durante el ciclón Yaku, hubo quebradas activadas en el distrito siete días seguidos, según la prensa y el INDECI.

La predicción existe: hay mapas de peligro, avisos oficiales y pronósticos de lluvia. Pero llega como un número o como un mapa técnico que el vecino no sabe leer, y cada dato está en un lugar distinto. VIGÍA los junta y los traduce a una respuesta para tu zona.

## Cómo funciona

<p align="center">
  <img src="docs/capturas/mi-zona.png" width="24%" alt="Mi zona: el nivel de hoy escrito, el porqué y el camino de la predicción a la recomendación">
  <img src="docs/capturas/copiloto.png" width="24%" alt="Copiloto: una pregunta con botón respondida al instante con los datos de la zona, sin IA generativa">
  <img src="docs/capturas/preparate.png" width="24%" alt="Prepárate en 5 pasos: el primer paso, elegir la zona">
  <img src="docs/capturas/yaku.png" width="24%" alt="Simulación guiada del ciclón Yaku: el aviso rojo del 12 de marzo de 2023 y la lluvia prevista día por día">
</p>
<p align="center"><em>Mi zona, el copiloto, "Prepárate en 5 pasos" y la simulación del ciclón Yaku. Capturas del enlace público en un celular de 390 px, 22 dic 2026, con el tema claro.</em></p>

**1. El modelo predice.** Un modelo de aprendizaje automático ordena el terreno del distrito de menos a más propenso a huaicos e inundaciones. El distrito está dividido en 44 sectores y cada uno tiene un índice de 0 a 100.

**2. VIGÍA lo traduce.** Para cada sector responde tres preguntas:

| Pregunta | De dónde sale la respuesta |
|---|---|
| ¿Qué tan propenso es el terreno aquí? | El modelo de riesgo. Da un índice relativo, no una probabilidad |
| ¿Hay algo que suba la alerta hoy? | El aviso de activación de quebradas del SENAMHI y el pronóstico de lluvia a 48 horas (GFS), que se descargan solos |
| ¿Qué hago? | El texto oficial publicado en gob.pe, citado tal cual, y los números de emergencia |

La alerta tiene cuatro niveles: normal, atención, alerta y alerta alta. Sube si el SENAMHI tiene un aviso vigente de Nivel 3 o más para el distrito, o si la lluvia prevista dentro del distrito llega a 15 mm en 48 horas. VIGÍA nunca emite una "alarma" ni le dice a nadie que evacúe.

**3. Los vecinos se avisan.** Un huaico baja por la quebrada, así que una foto tomada arriba puede avisar a los de abajo. Un vecino envía una foto con su ubicación; Gemini la clasifica (huaico, inundación o nada, y su gravedad); el punto se ubica en una quebrada y los suscriptores de los sectores aguas abajo reciben un aviso por Telegram. Quién recibe el aviso lo deciden reglas fijas, no el modelo:

- **Sin aviso a vecinos:** la foto no muestra nada, la gravedad es baja o no hay una quebrada confirmada a menos de 300 m.
- **Aviso de vecino:** un reporte de huaico o inundación con gravedad media o alta. El mensaje dice que no está confirmado.
- **Alerta comunitaria:** dos reportes de personas distintas en la misma quebrada en 30 minutos, o un reporte con un aviso del SENAMHI de Nivel 3 o más vigente.

Se rechazan las fotos reenviadas y las capturas de pantalla, y si Gemini falla no se avisa a nadie. Los mensajes nunca prometen tiempos de llegada ni dicen que un lugar es seguro.

**Mi zona.** Es la pantalla con la que se entra. Para el sector elegido muestra el nivel de hoy, el porqué en tres líneas y la cadena completa, del índice del modelo al nivel de alerta y a las tres primeras recomendaciones oficiales, con un enlace "¿De dónde sale esto?" que explica cada paso. Debajo van las próximas 48 horas, el espacio abierto más cercano con su aclaración, los reportes de vecinos y los teléfonos. Nada de esa pantalla usa IA generativa: sale de los datos y responde siempre.

**El copiloto.** Tiene dos formas de preguntar. Las preguntas con botón (cuatro, que cambian con el nivel de la zona) se responden con los datos, sin IA generativa: salen al instante y no tienen límite. La pregunta escrita va a Gemini, en español o en inglés. Gemini nunca contesta de memoria: pide los datos a nueve herramientas del proyecto y redacta con lo que devuelven. Cada respuesta trae tarjetas con esos mismos datos (nivel, lista para marcar, espacio abierto), las fuentes y la hora de cada dato armadas por el servidor, y dos botones: "Escuchar" y "Enviar a mi familia". Cada número de la respuesta se comprueba contra los datos; si alguno no tiene respaldo, la respuesta sale con una advertencia. Si Gemini falla o se acaba su cupo del día, el copiloto responde igual con los datos de la zona y lo dice. En Chrome, Edge y Android la pregunta también se puede dictar: un micrófono junto a "Enviar" pasa la voz a texto con el dictado del navegador y deja el texto en el cuadro, para revisarlo antes de enviarlo.

**Prepárate en 5 pasos.** Es la forma de poner la recomendación en práctica, con una sola acción por pantalla: elegir la zona, entender el nivel de hoy y qué significa cada uno de los cuatro, armar el plan familiar, activar los avisos por Telegram y practicar un reporte. El plan familiar sale de cuatro preguntas con botones (quiénes viven en casa, punto de reunión, mochila y contacto) y del texto oficial de gob.pe; no usa IA, así que nunca falla. La mochila trae la lista oficial del INDECI para marcar lo que ya se tiene, copiada tal cual. En el plan se puede escribir quién acompaña a quién, el lugar acordado y a quién llamar: es opcional, queda solo en el navegador (no va al servidor ni a la IA, y "Escuchar" no lo lee) y lo vacío sale como una línea en blanco. El plan se envía por WhatsApp desde el celular de la persona. El avance se guarda solo en el navegador y Mi zona lo muestra ("Tu preparación: 2 de 5"). Quien entra por primera vez ve una bienvenida de una pantalla que lleva a estos pasos.

**El reporte guiado.** Reportar son tres pasos, uno por pantalla: la foto, el lugar y enviar. Al final, una pantalla explica qué pasó: si la IA revisó la foto, en qué cauce cayó el punto, si se avisó a alguien y qué pasó con la foto. Hay un modo práctica, con un dibujo y un lugar de ejemplo, que recorre los mismos pasos sin enviar nada.

**Comunidad.** Una pestaña muestra los reportes aceptados de las últimas 24 horas, siempre como "Sin verificar", primero los de la zona de la persona y los que bajan hacia ella. De quien reportó solo se ve la zona ("Vecino de San Antonio"). Cada vecino puede marcar una vez "Yo también lo veo" o "Ya pasó". Dos "Yo también lo veo" de personas distintas en 30 minutos envían la alerta comunitaria aguas abajo, con las mismas reglas fijas de los avisos; dos "Ya pasó" lo dicen en la publicación y no envían nada. Comunidad no usa IA generativa.

**Mi cuenta (opcional).** VIGÍA funciona sin cuenta. Quien crea una (correo y contraseña, con Amazon Cognito) guarda sus lugares (casa, trabajo, colegio, familia) y ve el nivel de hoy de cada uno en cualquier celular; con esa misma sesión confirma reportes en Comunidad y reporta sin identificarse cada vez. De la persona se guarda solo un número derivado de su cuenta y los sectores que eligió; el correo queda en Cognito. Desde "Mi cuenta" se cierra la sesión o se borran la cuenta y sus datos.

**La voz.** El botón "Escuchar" de Mi zona, de cada respuesta del copiloto y de la ficha de un sector lee el texto con Amazon Polly (voz Lupe; con la página en inglés, Amy). El audio de cada texto se guarda en S3 para no pedirlo dos veces; el de la respuesta a una pregunta escrita y el del plan familiar no se guardan. Si Polly no responde, lee la voz del navegador.

**La prueba con marzo de 2023: "Revive el ciclón Yaku".** La app puede repetir, día por día, lo que habría dicho entre el 8 y el 21 de marzo de 2023. Un botón abre una guía de cinco momentos: la lluvia prevista que ya pasaba el umbral el 8 de marzo, el aviso rojo del SENAMHI del 12, la foto de un vecino, el aviso que llega aguas abajo y el balance. La lluvia y los avisos son los de esos días; el reporte del vecino y su mensaje están recreados con las reglas de hoy, y la pantalla lo dice. De los 7 días con huaicos habría tenido una alerta activa en 6. **No habría anticipado el 18 de marzo** (sin aviso vigente y 12,0 mm previstos, bajo el umbral), y la app lo dice. Un solo episodio no alcanza para calcular una tasa de aciertos.

<p align="center"><img src="docs/capturas/mapa.jpg" width="96%" alt="El mapa: el índice de riesgo de cada sector, las quebradas y el resumen de hoy en el distrito"></p>
<p align="center"><em>El mapa, en pantalla grande: índice de riesgo por sector, quebradas y el resumen de hoy.</em></p>

## Estado del proyecto

| Parte | Estado |
|---|---|
| Modelo de riesgo y riesgo por sector | Funciona |
| Modelo entrenado y validado en Amazon SageMaker | Hecho (12 dic). Cuaderno ejecutado: [notebooks/entrenar.ipynb](notebooks/entrenar.ipynb) |
| Alerta de 4 niveles con aviso del SENAMHI y lluvia prevista | Funciona |
| Asistente con fuentes y hora de cada dato | Funciona |
| Reporte con foto y avisos aguas abajo (web y Telegram) | Funciona. Falta la prueba con dos celulares |
| Bot de Telegram: preguntas, suscripción por sector y avisos | Funciona |
| Mapa, ficha del sector y panel "Hoy" | Funciona |
| Repetición de marzo de 2023 | Funciona |
| Página "Cómo funciona la IA", español e inglés, ajustes de accesibilidad | Funciona. Desde el 21 dic, tema claro (de entrada) u oscuro, que se elige en Ajustes, y los 115, 116 y 105 en un botón de la barra |
| Lista de accesibilidad: teclado, letra grande, alto contraste, nombres para lectores de pantalla y pantalla ampliada al 200 % | Revisada y corregida (13 dic) con un navegador de prueba. Falta oírla con un lector de pantalla de verdad y probarla con personas |
| "Mi zona" como pantalla principal, con la cadena predicción → recomendación | Funciona (12 dic), con el avance de los 5 pasos (13 dic) |
| Copiloto con preguntas de un toque (sin IA), respuestas en tarjetas y respaldo si Gemini falla | Funciona (12 dic) |
| Dictar la pregunta al copiloto (micrófono) | Funciona (13 dic) donde el navegador tiene dictado (Chrome, Edge, Android); en los demás el botón no aparece. Probado con un reconocedor de voz simulado; falta probarlo hablando de verdad |
| Bienvenida, "Prepárate en 5 pasos" y plan familiar | Funciona (13 dic). Sin IA. Con la lista oficial de la mochila (INDECI) y campos opcionales para nombres, que quedan en el navegador. Falta la prueba con una persona que no conozca la app |
| Simulación guiada "Revive el ciclón Yaku" | Funciona (13 dic). Lluvia y avisos reales; el reporte del vecino es recreado y se dice |
| Reporte guiado en 3 pasos, con modo práctica | Funciona (13 dic). Probado con Google, la IA y Telegram simulados |
| Comunidad: reportes de las últimas 24 h, "Yo también lo veo" y "Ya pasó" | Funciona (13 dic). En el servidor guarda en DynamoDB y la foto de cada reporte aceptado queda 7 días en S3. Probada con esos recursos de verdad; Google, la revisión de la foto y Telegram fueron simulados |
| Cuentas con Amazon Cognito y "Mis lugares" | Funciona (13 dic), con correo y contraseña. Probada en el enlace público con un usuario de prueba: entrar, guardar lugares, renovar la sesión, salir y borrar la cuenta. Falta probar el registro con un correo de verdad |
| Mapa con tres interruptores (riesgo, reportes, espacios abiertos) | Funciona (13 dic). Lugares y cauces, plegados en "Más capas"; las capas técnicas se explican y se abren desde "Cómo funciona la IA" |
| Lectura en voz alta con Amazon Polly | **Funciona (12 dic).** Si Polly no responde, lee la voz del navegador |
| Publicación en AWS (EC2, CloudFront, S3, CloudWatch) | **Publicada (12 dic).** Funcionan Mi zona, el copiloto (botones y pregunta escrita), el mapa, la voz, el bot y la descarga automática del aviso y del pronóstico. Probada en un celular de verdad (13 dic). Cómo se actualiza: [docs/aws.md](docs/aws.md) |

## El modelo de riesgo

El modelo ordena el terreno por susceptibilidad. No predice cuándo ocurrirá un huaico.

- **Datos.** 2.327 puntos dentro del distrito: 840 positivos del INGEMMET (su inventario de peligros y las zonas de flujo de detritos e inundación que mapeó en 2022) y 1.487 negativos al azar, a más de 300 m de cualquier positivo.
- **Variables.** Elevación y pendiente (SRTM), área de drenaje, altura sobre el cauce y distancia a la quebrada (MERIT Hydro), distancia al río (HydroSHEDS), lluvia de enero a marzo (CHIRPS) y agua superficial histórica (JRC).
- **Algoritmo.** Random Forest de 200 árboles (`RandomForestClassifier` de scikit-learn), con al menos 3 puntos por hoja y semilla fija.
- **Dónde se entrena.** En un notebook de Amazon SageMaker (instancia `ml.t3.medium`, región `us-east-2`). El cuaderno ya ejecutado, con sus resultados a la vista, es [notebooks/entrenar.ipynb](notebooks/entrenar.ipynb).
- **Validación espacial.** Un modelo puede sacar buena nota solo por reconocer el barrio. Por eso el distrito se parte en bloques de 2 km repartidos en 5 grupos: el modelo se entrena con cuatro y se prueba con el quinto, que nunca vio.

| Prueba (corrida del 12 dic en SageMaker) | AUC (0,5 es azar; 1 es perfecto) |
|---|---|
| Lo que muestra el mapa (modelo + regla de inundación), por bloques | **0,929 ± 0,012** |
| Modelo solo, por bloques | 0,945 ± 0,007 |
| Prueba difícil: peligro mapeado contra 300 lugares habitados sin peligro mapeado, modelo + regla | 0,855 ± 0,029 |

- **Regla de inundación.** El INGEMMET mapeó solo seis zonas de inundación, así que el modelo aprende bien las quebradas y mal el desborde del río. Encima se aplica una regla fija: un punto a menos de 5 m sobre el cauce y a menos de 500 m de un cauce que drena más de 100 km² recibe al menos 0,8. Ese 0,8 lo eligió el equipo; no sale de los datos.
- **De punto a sector.** El modelo predice un punto cada 60 m en todo el distrito (68.184 puntos). El índice de un sector es el promedio de sus puntos donde vive gente. Con cortes en 30 y 60 quedan 4 sectores de riesgo bajo, 16 de riesgo medio y 24 de riesgo alto.

**Límites.**

- El índice compara lugares del distrito entre sí. No es la probabilidad de que ocurra un huaico.
- Los ejemplos son zonas mapeadas por geólogos, no eventos con fecha: dicen dónde, no cuándo.
- Los negativos están lejos de los positivos, así que el modelo no vio casos difíciles en el borde de las zonas de peligro y sus notas son algo optimistas. Por eso se muestra la prueba difícil junto a la principal.
- El índice de un sector sale de puntos cada 60 m. El sector con menos puntos donde vive gente tiene solo 5: ahí el índice es menos firme.
- Los umbrales de la alerta (Nivel 3, 15 mm) y las reglas de los avisos entre vecinos son decisiones del equipo y no están calibrados con eventos reales.

**Cómo se entrena, paso a paso.**

1. `scripts/ee_tabla_entrenamiento.py` y `scripts/ee_grilla.py` leen las variables del terreno en Google Earth Engine y dejan dos tablas: `data/entrenamiento.csv` (los puntos de ejemplo) y `data/grilla.csv` (un punto cada 60 m).
2. Las dos tablas se suben al bucket de S3 del proyecto.
3. El notebook de SageMaker ([notebooks/entrenar.ipynb](notebooks/entrenar.ipynb)) las lee de S3, compara cuatro versiones del modelo con la validación espacial, entrena la elegida, predice la grilla y guarda en S3 el modelo (`model.joblib`), las métricas y el riesgo de cada sector.
4. `scripts/aplicar_riesgo.py` baja esos resultados (quedan en `data/sagemaker/`, tal como salieron) y los pasa a los archivos que lee la app: `data/sectores.geojson`, `data/modelo_metricas.json` y `data/riesgo.png`.

La app no carga el archivo del modelo; solo lee los resultados. Los números se publican como salieron, sin retocar. La versión anterior del modelo se hizo en Earth Engine (`scripts/ee_modelo_riesgo.py`) con los mismos datos: el orden de los sectores casi no cambió (correlación de 0,98) y un solo sector cambió de nivel.

## Arquitectura

Así está publicada desde el 13 dic. Comunidad (DynamoDB) y las cuentas (Cognito) son opcionales para quien usa la app: sin cuenta funciona igual.

```mermaid
flowchart LR
  EE["Earth Engine: variables del terreno y lluvia GFS"] --> SM["SageMaker (notebook): entrena y valida el modelo"]
  SM --> S3[("S3: datos, modelo, predicciones, audios y fotos")]
  S3 --> EC2["EC2 con Docker: web (FastAPI) y bot"]
  V["Vecino (web o Telegram)"] -->|HTTPS| CF["CloudFront"]
  CF --> EC2
  TG["Telegram"] <--> EC2
  EC2 --> PO["Polly: lectura en voz alta"]
  EC2 --> CW["CloudWatch: registros y alarma"]
  EE --> EC2
  SEN["SENAMHI: aviso de quebradas"] --> EC2
  EC2 -->|"API externa"| GEM["Gemini: pregunta libre y fotos"]
  EC2 --> DDB[("DynamoDB: comunidad y mis lugares")]
  V -->|"inicia sesión"| COG["Cognito: cuentas"]
  COG -->|"llaves públicas"| EC2
```

| Servicio de AWS | Para qué lo usa VIGÍA | Estado |
|---|---|---|
| Amazon SageMaker AI (notebook) | Entrena el modelo, lo valida por bloques y calcula el riesgo de cada sector | Hecho (12 dic) |
| Amazon S3 | Datos de entrenamiento, modelo, predicciones, audios y fotos de Comunidad | Bucket creado (privado, cifrado y solo por HTTPS) con los datos, el modelo y las predicciones. La app guarda ahí los audios de Polly y, por 7 días, las fotos de los reportes aceptados |
| Amazon EC2 | Corre el contenedor con la web y el bot | Funciona (12 dic): `t3.small` con Ubuntu y Docker |
| Amazon CloudFront | Da HTTPS y la dirección pública | Funciona (12 dic). El servidor solo acepta visitas que llegan por CloudFront |
| Amazon Polly | Lee en voz alta el nivel, los pasos y las respuestas | Funciona (12 dic), con el rol de la instancia y tope de gasto diario |
| Amazon CloudWatch | Registros de la app y alarma si el servidor se cae | Funciona (12 dic): registros por 7 días y alarma con aviso por correo |
| Amazon DynamoDB | Publicaciones y confirmaciones de Comunidad (se borran solas a los 7 días) y "Mis lugares" | Funciona (13 dic): tablas `vigia-comunidad` y `vigia-lugares`, de pago por uso. En una PC, sin ellas, la app guarda en su base SQLite |
| Amazon Cognito | Cuentas opcionales: correo y contraseña, con su pantalla de inicio de sesión | Funciona (13 dic): grupo de usuarios `vigia-usuarios`, nivel Essentials, sin funciones de pago |

**IA generativa: Gemini, como API externa.** Redacta las respuestas del asistente y clasifica las fotos. Amazon Bedrock no se usa porque no tenía cupo en la cuenta gratuita del proyecto.

Fuera de AWS: Google Earth Engine (variables del terreno y pronóstico), Telegram, OpenStreetMap y OpenFreeMap (mapa), y los datos del SENAMHI y el INGEMMET.

La aplicación es FastAPI con una web sin frameworks ni paso de compilación (MapLibre GL JS), un bot de Telegram y una base SQLite. Comunidad y "Mis lugares" usan DynamoDB cuando sus tablas están configuradas y esa misma base SQLite cuando no, así que en una PC funcionan sin AWS. Todo corre en una sola imagen de Docker.

## Privacidad y uso responsable

- **Telegram:** se guarda el número de chat, necesario para enviar avisos, y nada más de la persona.
- **Reportes desde la web y confirmaciones en Comunidad:** el inicio de sesión (con Google o con la cuenta de VIGÍA) sirve solo para distinguir personas y limitar el abuso. Se guarda un número derivado de un resumen de un solo sentido del identificador de la cuenta; nunca el nombre ni el correo.
- **Cuentas (opcionales):** el correo y la contraseña quedan en Amazon Cognito; VIGÍA no ve la contraseña ni guarda el correo en su base. Guarda solo los sectores que la persona marca como sus lugares, junto a ese número. La persona puede borrar su cuenta y sus datos desde "Mi cuenta".
- **Las fotos.** El navegador reduce la foto y le quita los datos de la cámara, incluido el GPS. El servidor la pasa a Gemini y conserva la clasificación y una línea de descripción. Donde está activado el guardado para Comunidad (`FOTOS_COMUNIDAD`), la foto reducida de un reporte aceptado se guarda 7 días en un bucket privado de S3 y se ve con un enlace que vale 10 minutos; después se borra sola. Las fotos rechazadas nunca se guardan. Sin esa opción, ninguna foto se guarda.
- **En Comunidad** solo se muestra la zona de quien reportó, nunca su nombre.
- La base guarda el punto exacto de un reporte, necesario para seguir la quebrada. La API pública lo redondea a unos 100 m y nunca dice quién reportó.
- **El plan familiar** y el avance de "Prepárate en 5 pasos" se guardan solo en el navegador de la persona. No se envían a VIGÍA ni a la IA. Los nombres y el teléfono que la persona escribe en su plan tampoco salen del navegador, salvo cuando ella misma envía el plan por WhatsApp.
- Lo que se escribe en el chat no se guarda. Antes de enviar el texto a Gemini se quitan teléfonos, correos y números de documento.
- **Dictar la pregunta:** la voz la convierte en texto el navegador, que para eso puede enviar el audio a su fabricante (Google en Chrome, Microsoft en Edge, Apple en Safari). VIGÍA no recibe ni guarda el audio: solo el texto, y recién cuando la persona toca "Enviar".
- Las preguntas y las fotos van a Gemini (Google), en su nivel gratuito. Por eso el chat pide no escribir nombre, teléfono ni dirección exacta.
- Cada respuesta cita la fuente y la hora del dato y aclara que no reemplaza las alertas oficiales. Si falta un dato, lo dice.
- Los reportes de vecinos aparecen siempre como "no verificado".
- Los espacios abiertos que sugiere la app están ordenados por el modelo; no son puntos oficiales de evacuación.

## Cómo correrlo en tu PC

Windows y PowerShell. Hace falta [uv](https://docs.astral.sh/uv/), que instala la versión exacta de Python y de cada librería fijada en `uv.lock`.

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"   # una vez por PC
git clone https://github.com/jessicasb20/VIGIA.git vigia
cd vigia
uv sync                       # crea .venv a partir de uv.lock
copy .env.example .env        # llena tus claves (.env nunca se sube)
uv run python scripts/verificar_entorno.py
```

`.env.example` lista las variables: una clave de la API de Gemini (nivel gratuito), el token de un bot de Telegram y un proyecto de Google Earth Engine. Las variables de AWS (`AWS_REGION`, `VIGIA_BUCKET`, `POLLY_VOZ`) sirven para la voz con Polly y para bajar los resultados del modelo con `scripts/aplicar_riesgo.py --descargar`. Para correr la app no hace falta AWS: los resultados del modelo ya están en `data/` y, sin sesión de AWS, "Escuchar" usa la voz del navegador.

```powershell
uv run uvicorn app.main:app --reload       # web: http://localhost:8000
uv run python bot/bot.py                   # bot de Telegram
uv run pytest                              # 425 pruebas, sin internet y sin claves
```

Abre `http://localhost:8000` y no `127.0.0.1`: el inicio de sesión con Google solo funciona en las direcciones registradas.

El aviso del SENAMHI y el pronóstico de lluvia se descargan solos al abrir la web o encender el bot, y se renuevan mientras la app corre. No están en git. Si una descarga falla, se conserva la copia anterior y cada respuesta la marca como desactualizada.

**Cómo está desplegado en AWS y cómo se actualiza:** [docs/aws.md](docs/aws.md).

### Estructura

```
app/        Backend en FastAPI: páginas y API, asistente, copiloto sin IA (preguntas con botón y tarjetas),
            herramientas y reglas de alerta, llamadas a Gemini, voz con Polly, clasificador de fotos,
            reglas de los avisos, Comunidad, cuentas (Cognito) y "Mis lugares", base SQLite
web/        Web sin frameworks: Mi zona, copiloto, "Prepárate en 5 pasos", Comunidad, Mi cuenta, simulación
            de Yaku, mapa con sus paneles, reporte guiado con foto, "Cómo funciona la IA"
bot/        Bot de Telegram
notebooks/  El cuaderno de SageMaker que entrena el modelo, ya ejecutado
scripts/    Descarga de datos, Earth Engine (variables, grilla, quebradas, pronóstico),
            aplicar_riesgo.py (pasa a la app los resultados de SageMaker), desplegar.sh (enciende la app
            en el servidor) y servidor.env (lo que no es secreto y solo vale en el servidor), verificaciones
docs/       aws.md: cómo está publicada en AWS y cómo se actualiza
            capturas/: las imágenes de este README
pruebas/    Pruebas automáticas (pytest) y las 30 preguntas de prueba del asistente
data/       Capas GeoJSON, tablas del modelo, sus resultados (data/sagemaker/) y archivos de marzo de 2023
```

## Fuentes de datos y créditos

Todo es gratuito. La misma lista, con enlaces, está en la página "Cómo funciona la IA".

Datos oficiales del Perú:

- **SENAMHI:** aviso de corto plazo ante posible activación de quebradas y avisos meteorológicos de lluvia de marzo de 2023.
- **INGEMMET (GEOCATMIN):** inventario de peligros geológicos, zonas de flujo de detritos e inundación (2022) y zonas críticas.
- **Presidencia del Consejo de Ministros e INDECI (gob.pe):** recomendaciones oficiales y números de emergencia, citados tal cual.

El mapa:

- © Colaboradores de OpenStreetMap (ODbL), vía Overpass API: barrios, colegios, centros de salud, refugios, espacios abiertos y cauces dibujados.
- Mapa base: OpenFreeMap © OpenMapTiles, con datos de OpenStreetMap.
- Relieve: Terrain Tiles (Tilezen Joerd, AWS Open Data). Datos de terreno SRTM y GMTED2010 por cortesía del U.S. Geological Survey; ETOPO1, de la U.S. National Oceanic and Atmospheric Administration.
- MapLibre GL JS (licencia BSD de 3 cláusulas).

El modelo, las quebradas y las imágenes de satélite:

- MERIT Hydro v1.0.1 (Yamazaki et al., 2019; CC BY-NC 4.0 / ODbL 1.0): área de drenaje y altura sobre el cauce.
- HydroSHEDS Free Flowing Rivers (Lehner y Grill, 2013; Grill et al., 2019): ríos.
- SRTM (NASA / USGS): elevación y pendiente a 30 m.
- CHIRPS (Climate Hazards Center, UC Santa Barbara): lluvia de enero a marzo.
- JRC Global Surface Water (Pekel et al., 2016).
- GHSL 2020 (Comisión Europea, JRC; CC BY 4.0): población y superficie construida.
- Contiene datos modificados de Copernicus Sentinel (2016-2023): imágenes de antes y después de Sentinel-2.
- NOAA GFS: pronóstico de lluvia a 48 horas, de hoy y de marzo de 2023.
- Google Earth Engine (uso no comercial): donde se calculan las variables, el pronóstico y las imágenes.

IA, mensajería y tipografía:

- Amazon SageMaker (notebook) y scikit-learn: entrenamiento y validación del modelo de riesgo.
- API de Gemini (Google, nivel gratuito): redacta las respuestas del asistente y clasifica las fotos.
- Google Identity Services: inicio de sesión para los reportes desde la web.
- Telegram Bot API.
- Wikimedia Commons: las 20 fotos de licencia libre con las que se probó el clasificador.
- Tipografías Archivo y Martian Mono (SIL Open Font License), servidas por Google Fonts.

## Equipo

Jessica y Eduardo.
