# VIGÍA en AWS · Plan de trabajo (11 al 14 de diciembre de 2026)

> Plan de trabajo de Jessica y Eduardo. **Va en el repositorio, como cualquier otro archivo** (decidido el 12 dic: los dos trabajan con él y se actualiza con `git pull` / `git push`). Como el repo es público, aquí nunca se escriben claves, tokens ni correos.
> Versión 3.9, domingo 13 dic (noche). Cambios de la 3.9: se cerró la lista de accesibilidad (opcional 14: la pantalla ampliada al 200 % y un repaso con teclado de lo nuevo, sección 10) y entró el micrófono del copiloto (sección 12, "Solo si sobra tiempo"). Cambios de la 3.8: se crearon en AWS los recursos de Comunidad y de las cuentas (dos tablas de DynamoDB, la regla de 7 días del bucket, el grupo de usuarios de Cognito y los permisos del rol), se activaron en el servidor y se probaron de verdad (sección 12). Cambios de la 3.7: entraron los opcionales 11 (Comunidad) y 13 (cuentas con Cognito y "Mis lugares"), programados y probados con todo simulado. Además, a pedido de Jessica: el plan familiar deja escribir nombres (quedan en el navegador), la mochila trae la lista oficial del INDECI, "Prepárate" y "Comunidad" tienen pestaña, las capas técnicas se mudaron a "Cómo funciona" y quien llega con el enlace de un sector ve un saludo corto (secciones 8 y 9). Jessica probó el enlace público en un celular de verdad y funciona. Cambios de la 3.6: "Prepárate en 5 pasos" (sección 8) y el resto de la interfaz (sección 9: bienvenida, simulación guiada, reporte guiado y mapa de tres interruptores) están hechos; con eso están los diez imprescindibles. Cambios de la 3.5: la voz con Polly (sección 10) y la publicación en AWS (sección 11) están hechas; la guía para actualizar el servidor es `docs/aws.md`. Cambios de la 3.4: el Bloque B (Mi zona y el copiloto) está hecho (sección 7). Cambios de la 3.3: el plan se sube a GitHub; el toolkit de AWS ya está conectado en la PC de Jessica (sección 5.6); el notebook `vigia-modelo` y su rol ya existen en el proyecto "Bootcamp AWS" (secciones 1 y 6); la limpieza del repositorio y el primer commit están hechos (sección 5.3); se agregó la comparación con lo que ya existe (sección 18). Todas las horas son de Lima (UTC-5).

## 0. En un minuto

- **Reto:** 1 · Copilotos inteligentes. Pide un modelo predictivo hecho en **Amazon SageMaker** y un asistente que convierta la predicción en una recomendación clara. Bedrock es opcional.
- **Qué es VIGÍA:** convierte la predicción de un modelo de riesgo de huaicos en una recomendación clara: qué tan en riesgo está tu zona esta noche y qué hacer.
- **Centro de la app:** *Mi zona* y el copiloto. Son la "recomendación clara" que pide el reto.
- **Entrega:** lunes 14 dic. Meta del equipo: **20:00**. Límite real: martes 15 a las 00:59.
- **Qué se entrega:** repositorio público con README, enlace de la demo en línea y un video de máximo 5 minutos.
- **Todo gratis:** AWS se paga con los créditos de la cuenta (160 USD). El plan gasta menos de 10 USD esta semana.
- **Dos reglas:** el domingo a las 18:00 se decide qué opcional entra, y el domingo a las 23:00 se congela el código.
- **PC principal:** la de Jessica. Eduardo entra a AWS y a GitHub con su invitación.

---

## 1. Lo que ya probamos en la cuenta de AWS (11 dic)

| Tema | Resultado | Decisión |
|---|---|---|
| **Tipo de cuenta** | Registro nuevo: proyecto "Bootcamp AWS", plan gratuito, 160 USD y 170 días | Se administra en settings.aws.com |
| **Región** | Ohio, `us-east-2`. No se puede cambiar | Todo se crea en `us-east-2` |
| **SageMaker** | **Confirmado.** La prueba del 11 dic se hizo en otro proyecto: una instancia de notebook `ml.t3.medium` arrancó y corrió scikit-learn 1.7.2 con Python 3.10. El 12 dic se creó la definitiva, `vigia-modelo`, en "Bootcamp AWS": arrancó sin problemas (plataforma `notebook-al2023-v1`, disco de 5 GB). Ese mismo día corrió ahí el cuaderno del modelo, con Python 3.10 y scikit-learn 1.7.2 (sección 6), y quedó **detenida**. Los trabajos de entrenamiento y la predicción por lotes tienen cupo 0 | El modelo se entrena en el **notebook de SageMaker** |
| **Bedrock** | Sin cupo. Todos los modelos Nova responden "Too many tokens per day"; solo pasa la primera llamada de cada modelo | **No se usa.** La organización confirmó que es opcional |
| **IA generativa** | Gemini sigue funcionando en su nivel gratuito | **Se mantiene Gemini** como API externa, y se dice abiertamente |
| **Transcribe y Translate** | Solo con plan de pago | Para hablarle a la app: el reconocimiento de voz del navegador |
| **Polly** | Disponible. En Ohio solo hay voces estándar | Voz estándar. **Probada el 12 dic:** la voz `Lupe` devolvió el audio de una frase sin errores |
| **CloudFront** | Disponible con pago por uso. Los planes de tarifa plana no sirven en cuentas gratuitas | Pago por uso: centavos. No activar WAF |
| **Usuarios** | No hay usuarios IAM con consola. Se invita por correo | Invitar a Eduardo desde AWS Settings |
| **Cobros** | El plan gratuito termina cuando se acaban los créditos o a los 6 meses. No se cobra mientras no pases a plan de pago | No pasar a plan de pago |

Lección de hoy: **los cupos que muestra la consola no siempre son los reales.** Cada servicio se confirma usándolo, no leyendo un número.

---

## 2. El reto y cómo nos califican

**Reto 1 · Copilotos inteligentes (texto editado el 11 dic).** Construir una solución que combine un modelo predictivo creado con Amazon SageMaker y, opcionalmente, las capacidades generativas de Amazon Bedrock, para crear un asistente que ayude a anticipar y resolver un problema. La pregunta del reto: cómo lograr que una predicción deje de ser un número difícil de interpretar y se convierta en una recomendación clara que cualquier persona pueda poner en práctica.

**Cómo cumple VIGÍA**

| Lo que pide el reto | Lo que hace VIGÍA |
|---|---|
| Modelo predictivo creado con SageMaker | Un Random Forest de riesgo de huaico, entrenado y validado en un notebook de SageMaker |
| Un asistente | *Mi zona* y el copiloto |
| Anticipar | El nivel de las próximas 48 horas: modelo, lluvia prevista y aviso del SENAMHI |
| Una recomendación clara | "Qué hacer ahora" en 3 acciones, el plan familiar y los avisos entre vecinos |
| Que la entienda alguien sin conocimientos técnicos | Lenguaje sencillo, semáforo de 4 niveles, lectura en voz alta y la guía de 5 pasos |
| Bedrock (opcional) | No se usa: no tenía cupo en la cuenta. La parte generativa va con Gemini, como API externa |

**Frase que va tal cual en el README y al inicio del video:**

> VIGÍA convierte la predicción de un modelo de riesgo de huaicos en una recomendación clara: qué tan en riesgo está tu zona esta noche y qué hacer.

**Entregables (según las bases)**

1. Repositorio público en GitHub con README.
2. Enlace de la demo en línea: una página web que funcione.
3. Video de **máximo 5 minutos** (uno por equipo), con los objetivos, los componentes, una demo funcionando y cómo se usó cada servicio de AWS. Si pasa de 5 minutos, queda fuera de la elección de ganadores. Apuntamos a 4:30.
4. Diagrama de arquitectura: no es obligatorio, pero se valora.

**Criterios**

| Criterio | Peso | Cómo lo ganamos |
|---|---|---|
| Uso de servicios de AWS | 35 % | SageMaker como núcleo; S3 para datos y resultados; EC2 y CloudFront para publicar; Polly para la voz; CloudWatch. DynamoDB si entra Comunidad |
| Impacto tecnológico | 25 % | Necesidad real: huaicos de 2017 y 2023, 231 mil personas en el distrito |
| Innovación | 25 % | Riesgo por sector (44 sectores), avisos entre vecinos de la misma quebrada y bajo costo. Comparación con SILVIA, Geoquebradas y SISMATE |
| Software funcional y entregables | 15 % | Enlace que abre a la primera, repo ordenado, README que permite instalarlo |

**Fechas:** cierre el 14 dic a las 23:59 (UTC-6), que es el martes 15 a las 00:59 en Lima. Ganadores: 17 dic. La demo sigue encendida al menos hasta ese día.

---

## 3. Qué hay dentro de la app

| Sección | Qué hace |
|---|---|
| **Bienvenida** | Explica qué es en tres líneas, pide elegir tu zona y ofrece idioma |
| **Mi zona** | El centro: nivel de hoy, de dónde sale, próximas 48 horas, qué hacer ahora, espacio abierto más cercano y números de emergencia |
| **Copiloto** | Preguntas con botones y pregunta libre. Respuestas con tarjetas, y cada una se puede escuchar |
| **Prepárate en 5 pasos** | La forma de poner la recomendación en práctica: zona, nivel, plan familiar, avisos y práctica de reporte |
| **Reportar** | Tres pasos guiados: foto, ubicación y enviar |
| **Comunidad** (opcional) | Reportes de vecinos con "Yo también lo veo" y los avisos oficiales |
| **Mapa** | Tres capas: riesgo, reportes y espacios abiertos |
| **Simulación** | "Revive el ciclón Yaku" en 5 momentos |
| **Cómo funciona** | El modelo, sus métricas, sus límites, las fuentes y la privacidad |

Diseño de referencia: "VIGÍA · Pantallas nuevas" (https://claude.ai/artifact/6opbhwymjT6MfnBcwho4PA), con 6 pantallas.

### Lista de lo que se integra

**Imprescindible**

1. Modelo de riesgo entrenado en el notebook de SageMaker, con validación espacial y riesgo por sector.
2. Mi zona como pantalla principal, con la cadena "predicción → recomendación" a la vista.
3. Copiloto: preguntas con botones, respuestas con tarjetas y pregunta libre con Gemini.
4. Bienvenida.
5. "Prepárate en 5 pasos".
6. Simulación guiada "Revive el ciclón Yaku".
7. Reporte guiado en 3 pasos.
8. Mapa simplificado a 3 capas.
9. Lectura en voz alta con Polly.
10. Publicación en AWS: EC2, CloudFront, S3, CloudWatch y Budgets.

**Si se puede (se decide el domingo a las 18:00)**

11. Comunidad: reportes con "Yo también lo veo" y "Ya pasó", guardados en S3 y DynamoDB.
12. Quechua en prueba.
13. Cuentas con Cognito y "Mis lugares".
14. Lista completa de accesibilidad.

**Solo si sobra tiempo:** hablarle al copiloto con el micrófono y una línea de tiempo de avisos oficiales. (El micrófono entró el 13 dic; la línea de tiempo, no.)

**Fuera:** Bedrock, chat entre usuarios, aimara, noticias.

---

## 4. Arquitectura y costos

```mermaid
flowchart LR
  EE["Earth Engine: variables del terreno y lluvia GFS"] --> SM["SageMaker (notebook): entrena y valida el modelo"]
  SM --> S3[("S3: datos, modelo, predicciones, audios")]
  S3 --> EC2["EC2 con Docker: web (FastAPI) y bot"]
  V["Vecino (web o Telegram)"] -->|HTTPS| CF["CloudFront"]
  CF --> EC2
  TG["Telegram"] <--> EC2
  EC2 --> PO["Polly: lectura en voz alta"]
  EC2 --> CW["CloudWatch: registros y alarma"]
  EE --> EC2
  SEN["SENAMHI: aviso de quebradas"] --> EC2
  EC2 -->|"API externa"| GEM["Gemini: pregunta libre y fotos"]
  EC2 -.-> DDB[("DynamoDB: comunidad")]
  COG["Cognito: cuentas"] -.-> EC2
```

Las líneas punteadas son los opcionales.

| Servicio | Para qué lo usa VIGÍA | Costo aproximado |
|---|---|---|
| **SageMaker AI** (notebook `ml.t3.medium`) | Entrena el Random Forest, lo valida por bloques de 2 km y calcula el riesgo de la grilla | ≈0,05 USD por hora encendido |
| **S3** | Datos de entrenamiento, modelo, predicciones y audios | Centavos |
| **EC2** `t3.small` | Corre el contenedor con la web y el bot | ≈0,50 USD al día |
| **Disco e IP fija** | 20 GB y una Elastic IP | ≈0,17 USD al día |
| **CloudFront** | Da HTTPS y la dirección pública | Centavos |
| **Polly** | Lee en voz alta el nivel, los pasos y las respuestas | Centavos |
| **CloudWatch** | Registros de la app y alarma si el servidor se cae | Centavos |
| **Budgets** | Aviso por correo si el gasto sube | Gratis |
| Opcionales: DynamoDB, Cognito | Comunidad y cuentas | Centavos |

**Total estimado:** menos de 10 USD hasta el 17 dic, y unos 25 a 35 USD por cada mes encendido. Son estimaciones; el dato real está en la página de créditos de AWS Settings.

**Fuera de AWS, y también gratis:** Gemini (nivel gratuito), Earth Engine (uso no comercial), Telegram, OpenStreetMap y OpenFreeMap, Google Fonts, GitHub y los datos del SENAMHI y el INGEMMET.

**Sobre Gemini:** se dice en el README, en el diagrama y en el video. Texto sugerido: "IA generativa: Gemini, como API externa. Amazon Bedrock es opcional en el reto y no tenía cupo en la cuenta gratuita del proyecto".

---

## 5. Lo que falta de la preparación

### 5.1 Discord y cuenta

- [x] Confirmar que los dos están en el **Reto 1** en el Discord.
- [x] **Instancia `vigia-modelo` creada** en "Bootcamp AWS" (12 dic), con el rol `vigia-sagemaker`. Quedó detenida.
- [ ] **Detener la instancia `vigia-modelo`** cada vez que no se use: *Actions* → *Stop*. No borrarla. Encendida gasta unos 0,05 USD por hora.
- [x] Bucket de práctica borrado (12 dic; estaba vacío). El bucket de la pila `CDKToolkit` se dejó: no es de VIGÍA y no gasta.
- [x] **Invitar a Eduardo a AWS:** settings.aws.com → *Team* → *Invite new team member* → su correo → marcar el proyecto → *Send invitation*. Tiene 14 días para aceptar.
  - Queda con acceso de administrador a los servicios del proyecto.
  - No puede invitar gente, ver la facturación ni cambiar límites de gasto.
  - Lo que él cree gasta los créditos de Jessica.
- [x] **Presupuesto:** Billing and Cost Management → *Budgets* → costo mensual de 25 USD con avisos al 50, 80 y 100 %. En opciones avanzadas, **desmarcar "Credits"**; si no, el gasto siempre sale en 0 y el aviso nunca llega.

### 5.2 Prueba de Polly (1 minuto)

En CloudShell:

```bash
aws polly synthesize-speech --region us-east-2 --engine standard --voice-id Lupe \
  --output-format mp3 --text "Tu zona está en alerta. Ten lista tu mochila." voz.mp3 && ls -l voz.mp3
```

Si aparece `voz.mp3` con tamaño mayor a cero, Polly funciona. Para oírlo: menú *Actions* de CloudShell → *Download file* → `voz.mp3`. Si falla, la lectura en voz alta sigue con la voz del navegador, como hoy.

### 5.3 Repositorio nuevo: `VIGIA`

1. [x] Repositorio **`VIGIA`** creado en GitHub (`https://github.com/jessicasb20/VIGIA`), público.
2. [x] Código copiado a una carpeta nueva, con su `.env` y con `origin` apuntando al repositorio.
3. **Limpieza antes del primer commit** (hecha el 12 dic):
   - [x] Borrados los documentos y las capturas de la versión anterior. Se rehacen con la interfaz nueva.
   - [x] `CLAUDE.md` reescrito con las reglas de este proyecto: AWS, `uv`, PowerShell, textos en español.
   - [x] README nuevo en español (esquema en la sección 14), con lo que falta marcado como pendiente. Se completa para la entrega.
   - [x] `.env.example` nuevo (sección 5.4).
   - [x] `pyproject.toml`: descripción en español.
   - [x] `web/como-funciona.html`: quitados los textos que ya no aplican. Faltan los que cambien con la interfaz nueva.
   - [x] `PLAN-VIGIA-AWS.md` se sube con lo demás (no va en `.gitignore`).
   - [x] Revisión de seguridad: `.env` ignorado, sin claves ni tokens en los archivos, sin números de cuenta de AWS.
4. [x] Primer commit (12 dic): `feat: versión inicial de VIGÍA para su implementación en AWS`.
5. [x] Primera subida a GitHub (12 dic, rama `main`).

6. **Invitar a Eduardo:** repositorio → *Settings* → *Collaborators* → *Add people*. Él clona, copia su `.env` y corre `uv sync` y `uv run pytest`.

### 5.4 `.env.example` nuevo

```
# IA generativa (API externa)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash

# AWS (en el servidor las credenciales salen del rol; nunca van claves aquí)
AWS_REGION=us-east-2
VIGIA_BUCKET=vigia-0000
POLLY_VOZ=Lupe

# Telegram y datos
TELEGRAM_BOT_TOKEN=
EE_PROJECT=
# GOOGLE_CLIENT_ID=
# TELEGRAM_BOT=
# EE_SERVICE_ACCOUNT_JSON=      (solo en el servidor)
# VIGIA_DB=

# Opcionales
# TABLA_COMUNIDAD=vigia-comunidad
```

### 5.5 Telegram

Un token de bot no puede escuchar en dos lugares. Antes de encender el bot en AWS, **apagar el servicio donde corre hoy**. La base de suscriptores en AWS empieza vacía.

### 5.6 Conectar Claude Code (o Kiro) a tu proyecto de AWS

Con el **Agent Toolkit for AWS**, el agente puede crear y revisar recursos de tu proyecto desde tu PC: el bucket, el rol, la instancia EC2, CloudFront y las alarmas. No reemplaza a Claude Code ni a Kiro: es lo que los conecta con AWS. Es opcional (todo el plan se puede hacer a mano en la consola), pero ahorra tiempo.

**Estado (12 dic):** en la PC de Jessica ya está conectado, con el perfil `bootcamp` de la AWS CLI (proyecto "Bootcamp AWS", `us-east-2`). Si las herramientas de AWS no cargan, venció la sesión: `aws login --region us-east-2 --profile bootcamp` y reiniciar el agente. Eduardo todavía tiene que hacer estos pasos en su PC.

**Antes de empezar**

- `uv` instalado (ya lo tienen).
- Claude Code o Kiro abierto en la carpeta del proyecto.

**Pasos (unos 15 minutos)**

1. En la página de inicio de la consola de AWS, busca el recuadro "Connect your AI coding agent to AWS" y pulsa **Copy agent prompt**. El texto ya incluye la región de tu proyecto.
2. Pega ese texto **en el chat del agente**, no en PowerShell.
3. El agente instala la AWS CLI si falta y se detiene en dos pasos que solo tú puedes hacer:
   - `aws login`: abre el navegador. Entra con tu cuenta y elige el proyecto "Bootcamp AWS".
   - `aws configure agent-toolkit`: un asistente con preguntas. Elige tu agente y acepta lo que propone.
4. Reinicia el agente y compruébalo con un pedido que no cambie nada: "¿Con qué cuenta y en qué región estoy conectada? Lista mis buckets de S3". Debe responder con tu proyecto y `us-east-2`.

**Si el botón no aparece o algo falla, la vía manual**

```powershell
winget install -e --id Amazon.AWSCLI    # cierra y vuelve a abrir PowerShell
aws --version                           # 2.32 o más
aws login
aws configure agent-toolkit
```

En Claude Code también se puede instalar el complemento con `/plugin install aws-core@claude-plugins-official` y luego `/reload-plugins`.

**Cuidados**

- El agente actúa con **tu** acceso de administradora y gasta **tus** créditos. Pídele siempre: "dime qué vas a crear y cuánto cuesta, y espera mi OK".
- Todo en `us-east-2`. Nada de pasar a plan de pago ni de activar funciones avanzadas.
- No le pegues tokens ni claves en el chat. La regla que impide leer el `.env` se mantiene en el repo nuevo.
- Después de la configuración corre `git status`: si aparecieron archivos nuevos en la carpeta, revísalos antes de subirlos.
- La sesión dura 12 horas y se renueva sola. No se crean claves de acceso.
- Eduardo hace lo mismo en su PC y, al entrar con `aws login`, elige el proyecto de Jessica.

**Para qué usarlo en este plan**

| Tarea | Sección |
|---|---|
| Crear el bucket y subir los CSV | 6 |
| Encender y detener la instancia del notebook | 6 |
| Crear el rol, la instancia EC2, la Elastic IP y el grupo de seguridad | 11.1 y 11.2 |
| Crear la distribución de CloudFront | 11.4 |
| Crear la alarma de CloudWatch | 11.5 |

Ejemplo de pedido: "Lee la sección 11 de PLAN-VIGIA-AWS.md y crea esos recursos en us-east-2, uno por uno. Antes de cada uno dime qué vas a crear y espera mi OK."

**Lo que sigue siendo manual:** el inicio de sesión en el navegador, pegar los secretos en el `.env` del servidor y todo lo de facturación.

---

## 6. Bloque A · Modelo de riesgo en SageMaker (imprescindible 1)

Es lo único que el reto exige. Va primero.

**Objetivo:** que el Random Forest se entrene y valide dentro de SageMaker, y que de ahí salga el riesgo de cada uno de los 44 sectores.

**Entradas**

- `data/entrenamiento.csv`: 2.675 puntos con 9 variables del terreno. Ya existe.
- `data/grilla.csv` (nuevo, hecho el 12 dic): 68.184 puntos, uno cada 60 m en todo el distrito, con las mismas variables más `sector_id`, `inundable` y `zona_ingemmet` (si el punto cae en una zona mapeada por el INGEMMET; sirve para la prueba "donde vive gente"). Se exporta una sola vez desde Earth Engine con `scripts/ee_grilla.py`, que reutiliza `variables()` y `zona_inundable()`. El mismo script agregó la columna `inundable` a `data/entrenamiento.csv` y comprobó que una lectura nueva de esos puntos da exactamente los mismos valores que la tabla.

**Estado (12 dic): hecho, menos las capturas para el video (paso 7).** El cuaderno corrió completo en `vigia-modelo` y la app ya muestra sus resultados.

**Pasos**

1. [x] Crear el bucket en `us-east-2`, con el acceso público bloqueado. Creado el 12 dic: **`vigia-6664`** (privado, cifrado y solo por HTTPS). Carpetas: `entrenamiento/`, `grilla/`, `modelo/`, `predicciones/`, `audios/` y `notebooks/`. Cada uno pone `VIGIA_BUCKET=vigia-6664` en su `.env`.
2. [x] Subir los dos CSV y `grilla/sectores.geojson` (el cuaderno lo usa solo para los nombres de los sectores). Se subieron con la AWS CLI.
3. [x] Confirmar que el rol del notebook puede leer y escribir en el bucket. Probado: el cuaderno leyó las tablas y guardó sus resultados. El rol es `vigia-sagemaker` y solo tiene permiso sobre los buckets cuyo nombre empieza con `vigia-`.
4. [x] Encender `vigia-modelo` y ejecutar `notebooks/entrenar.ipynb`. Corrió en 58 segundos con Python 3.10 y scikit-learn 1.7.2:
   - **Primera celda:** `%pip install -q scikit-learn matplotlib`. Ninguna de las dos viene instalada en el entorno `conda_python3` y se pierden cada vez que la instancia se detiene.
   - Lee los dos CSV de S3 y quita puntos repetidos.
   - Validación cruzada **espacial**: bloques de 2 km en 5 grupos (`StratifiedGroupKFold`). Se mide solo con positivos del INGEMMET contra negativos. Compara las cuatro versiones del modelo y elige la d.
   - Entrena el modelo final: `RandomForestClassifier(n_estimators=200, min_samples_leaf=3, random_state=42)`, sin los puntos de Sentinel y sin `frac_construida`.
   - Predice la grilla, aplica la regla de inundación (el mayor entre el modelo y 0,8 si el punto es inundable) y promedia por sector solo donde vive gente (`frac_construida > 0,05`).
   - Guarda en S3 `modelo/model.joblib`, `modelo/metricas.json`, `predicciones/riesgo_sectores.json` y `predicciones/riesgo_grilla.csv`.
5. [x] Pasar los resultados a la app: `uv run python scripts/aplicar_riesgo.py --descargar`. Baja los tres archivos a `data/sagemaker/` y escribe `data/sectores.geojson` (riesgo, nivel, factores), `data/modelo_metricas.json`, `data/riesgo.png` y el índice de `data/puntos_seguros.geojson`.
6. [x] Guardar en el repo el cuaderno **ya ejecutado**, con sus resultados a la vista: `notebooks/entrenar.ipynb`. Es la evidencia del entrenamiento.
7. [ ] **(Jessica)** Tomar capturas para el video: el cuaderno en SageMaker y las métricas. Cómo: encender la instancia desde la consola de SageMaker (Notebooks), abrir JupyterLab, abrir `entrenar.ipynb` (ya está ahí, ejecutado), elegir el núcleo `conda_python3` y usar "Run All Cells" (tarda cerca de un minuto). Al terminar, **detener la instancia**.
8. [x] **Detener la instancia** al terminar. Quedó detenida el 12 dic.
9. [x] Actualizar la página "Cómo funciona": los números salen del JSON nuevo, y el texto dice que el modelo se entrena en un notebook de Amazon SageMaker y enlaza al cuaderno.

**Resultados del 12 dic (los que muestra la app)**

- AUC por bloques: modelo solo 0,945 ± 0,007; modelo + regla de inundación 0,929 ± 0,012. Prueba difícil, donde vive gente: 0,855 ± 0,029. Reparto al azar, solo para comparar: 0,959.
- Sectores: 4 bajo, 16 medio y 24 alto. Frente al modelo anterior (hecho en Earth Engine) el orden de los sectores casi no cambió (correlación 0,98) y un solo sector cambió de nivel: Virgen de Guadalupe pasó de alto a medio.
- Límite nuevo, ya escrito en la página: el índice de cada sector sale de puntos cada 60 m, y el sector con menos puntos donde vive gente (Virgen de Guadalupe) tiene solo 5.

**Para volver a entrenar**

1. Si cambian los datos: `uv run python scripts/ee_grilla.py` y subir los CSV al bucket.
2. Encender la instancia, abrir `entrenar.ipynb` en JupyterLab y correr todas las celdas. Detener la instancia.
3. `uv run python scripts/aplicar_riesgo.py --descargar`, luego `uv run pytest`. Las pruebas tienen escritos los números de la corrida: si cambian, se actualizan en `pruebas/test_web.py`.

**Cuidados**

- La app **no carga el archivo del modelo**; solo lee los JSON. Así no importa que el notebook use scikit-learn 1.7.2 y la app otra versión.
- Los números van a cambiar un poco frente a los que muestra hoy la web. Se publican los nuevos, sin retocar.
- El mapa por píxel (`riesgo.png`) deja de usarse: la capa de riesgo pasa a ser los sectores coloreados.
- El índice sigue siendo relativo (0 a 100), nunca un porcentaje de probabilidad.

**Listo cuando**

- El cuaderno corre completo en SageMaker.
- El AUC espacial queda cerca de 0,9 y los sectores con más riesgo siguen siendo los de las quebradas conocidas. Si no, hay un error en los datos: revisar antes de seguir.
- `uv run pytest` pasa.

---

## 7. Bloque B · De la predicción a la recomendación (imprescindibles 2 y 3)

Es el corazón del reto: que el número del modelo se convierta en algo que cualquiera entienda y pueda hacer.

**Estado (12 dic): hecho.** Mi zona es la pantalla de entrada y el copiloto tiene su pestaña. Probado con las pruebas automáticas (297) y en un navegador de prueba: celular, 820, 1280 y 1440 px, español e inglés, letra enorme, hoy y simulación. Falta verlo en un celular de verdad.

Cómo quedó:

- **Tres vistas en la misma página:** Mi zona, Copiloto y Mapa, con la navegación abajo en celular y a la izquierda en pantalla grande (`web/zona.css`, `irA()` en `web/index.html`). El mapa sigue en `#mapa` y el copiloto en `#copiloto`; el botón Atrás del navegador funciona. Comunidad no aparece porque no está hecha (opcional 11).
- **Mi zona** (`web/zona.js`, `GET /api/mi_zona`, `herramientas.mi_zona`): la zona elegida, el semáforo de 4 niveles, el porqué en tres líneas, la cadena índice → nivel → 3 acciones con "¿De dónde sale esto?", qué hacer ahora (texto oficial de gob.pe, con casillas), próximas 48 horas, espacio abierto con su aclaración, avisos por Telegram, reportes de vecinos y los cuatro teléfonos. Con un solo desplazamiento se ve el nivel y qué hacer.
- **Copiloto** (`web/copiloto.js`, `app/copiloto.py`, `GET /api/copiloto`): 4 preguntas con botón que cambian con el nivel de la zona y se responden sin Gemini; `/api/chat` devuelve `tarjetas`; la pregunta escrita va a Gemini con la zona elegida; si Gemini falla y se sabe la zona, responde con los datos y lo dice (`sin_ia`); cada respuesta tiene "Escuchar" y "Enviar a mi familia".

Lo que NO quedó como decía el plan, para que nadie lo busque:

- **"Tu preparación" (avance de los 5 pasos)** no está en Mi zona: se agrega con el Bloque C.
- **"Próximas 48 horas" muestra el total de las 48 horas**, no un detalle por horas: el pronóstico que baja `scripts/ee_pronostico.py` solo trae el total. El servidor ya deja pasar los tramos de 12 horas si algún día el archivo los trae (`tramos`).
- **"Enviar a mi familia"** abre el menú de compartir del celular (o WhatsApp en computadora) con el texto de la respuesta y el enlace de la zona. No pasa por el servidor.
- Un enlace compartido (`?sector=Nombre`) abre Mi zona de ese sector; solo se guarda como "mi zona" si la persona no tenía ninguna.

### 2 · Mi zona (pantalla principal)

- Reemplaza al mapa como inicio.
- De arriba abajo: zona elegida y botón de emergencia; semáforo con los 4 niveles; el porqué en tres líneas; próximas 48 horas; qué hacer ahora; espacio abierto más cercano con su aclaración; tu preparación (avance de los 5 pasos); reportes de vecinos; números de emergencia.
- **La cadena a la vista:** índice del modelo (por ejemplo, 86 de 100) → nivel (Alerta) → 3 acciones. Con un enlace "¿De dónde sale esto?" que explica, en palabras simples, qué mira el modelo y qué tan bien acierta.
- Backend: endpoint nuevo `/api/mi_zona?sector_id=`, que junta lo que hoy dan `/api/alerta`, `/api/pronostico`, `/api/que_hacer`, `/api/punto_seguro` y `/api/reportes`.
- **Listo cuando:** se entiende el nivel y qué hacer sin desplazar la pantalla más de una vez.

### 3 · Copiloto

- Pasa de botón flotante a pestaña propia.
- **Preguntas con botones:** 3 o 4, según el nivel de la zona. Se responden con los datos de las herramientas, **sin llamar a Gemini**: son instantáneas y no tienen límite.
- **Respuestas con tarjetas:** `/api/chat` devuelve, además del texto, una lista `tarjetas` armada con los datos de las herramientas: nivel, lista para marcar, espacio abierto y fuentes.
- **Pregunta libre:** va a Gemini con las herramientas, como hoy.
- **Si Gemini falla o se acaba su cupo diario:** la app responde igual con los datos y lo avisa en una línea.
- Botones en cada respuesta: "Escuchar" y "Enviar a mi familia".
- **Listo cuando:** las preguntas con botones responden al instante, y una pregunta libre responde con fuente y hora.

---

## 8. Bloque C · "Prepárate en 5 pasos" (imprescindible 5)

Es la forma de poner la recomendación en práctica. Va después de Mi zona y el copiloto.

**Estado (13 dic): hecho.** Los 5 pasos tienen su propia vista (`#preparate`) y Mi zona muestra la tarjeta "Tu preparación: 2 de 5". Probado con las pruebas automáticas y en un navegador de prueba: el recorrido completo desde la bienvenida hasta "Tu preparación está completa", en celular y 1280 px, español e inglés, letra enorme, alto contraste y solo con el teclado. Falta la prueba que de verdad importa: una persona que nunca vio la app (lunes 14, 09:00).

Cómo quedó:

- **Dónde está** (`web/prepara.js`, `web/prepara.css`): una vista de la misma página, con su pestaña "Prepárate" en la navegación (desde el 13 dic en la tarde; antes se entraba solo por la tarjeta de Mi zona). También se abre con el enlace `/#preparate`. Arriba van el título, los cinco pasos (se puede tocar cualquiera) y "2 de 5 pasos listos".
- **No usa IA ni manda nada al servidor:** solo lee `/api/mi_zona` y `/api/que_hacer`. Lo vigila `pruebas/test_prepara.py`.
- **Paso 1:** el mismo buscador de Mi zona (barrio o "Usar mi ubicación"). Si ya había una zona elegida, solo pide confirmarla.
- **Paso 2:** el nivel de hoy escrito, la frase del porqué, a qué nivel subiría la zona con un aviso o lluvia fuerte, y qué significa cada uno de los 4 niveles.
- **Paso 3:** cuatro preguntas con botones, una por pantalla (quiénes viven contigo, punto de reunión, mochila, contacto) y al final el plan, que se puede escuchar y enviar por WhatsApp.
  - **El plan deja escribir** (desde el 13 dic en la tarde, pedido de Jessica): quién acompaña a las niñas y los niños, a las personas mayores y a quien necesita ayuda, quién lleva a las mascotas, el lugar acordado, y el nombre y el teléfono de la persona a quien llamar. Es opcional: lo vacío sale como una línea en blanco. Lo escrito se guarda solo en el navegador: no va al servidor ni a Gemini, y "Escuchar" lo salta (la voz es de Amazon Polly). Solo viaja cuando la persona envía su plan por WhatsApp. Hay un botón "Borrar lo que escribí".
  - **La mochila trae la lista oficial del INDECI** para marcar lo que ya se tiene: 27 artículos indispensables en 7 grupos y los específicos (bebés, uso femenino, mascotas, adulto mayor, otros). Está copiada tal cual del tríptico "El combo de la supervivencia" (INDECI, 2019) en `data/que_hacer.json` → `mochila.lista`, sin agregar ni cambiar artículos. Se llega al responder "Todavía no" o desde el plan. El plan dice cuántos artículos hay y, si faltan 8 o menos, cuáles.
- **Paso 4:** "Abrir Telegram" con el enlace del sector (en computadora, también el QR) y "Ya activé los avisos".
- **Paso 5:** la práctica de reporte (sección 9, punto 7). El paso se marca solo al terminarla.
- **Avance guardado** en el navegador (`vigia_preparacion`): se puede salir y volver al mismo paso. Si la persona cambia de zona, se le pide revisar el punto de reunión y los avisos, que dependen de la zona.
- **Cierre:** "Tu preparación está completa", con "Enviar mi plan por WhatsApp", "Volver a Mi zona" y "Ver mi plan". Si quedaron pasos sin hacer, dice cuáles faltan.

Lo que NO quedó como decía el plan, para que nadie lo busque:

- **Los nombres del plan no se guardan en VIGÍA:** se escriben en el plan, pero quedan en el navegador de la persona (ver "Paso 3"). La primera versión, del 13 dic en la mañana, dejaba solo líneas en blanco.
- **El punto de reunión** se elige entre los espacios abiertos que ya muestra Mi zona, "otro lugar que ya acordamos" o "todavía no lo decidimos". Siempre con la aclaración de que no es un punto de evacuación oficial.
- **El paso 2 lee `/api/mi_zona`**, no `/api/alerta`: ya trae el nivel con su explicación.
- **El audio del plan familiar no se guarda en el bucket** (dice quiénes viven en la casa). El de los otros pasos sí, como el resto de "Escuchar".
- **"Menos de 5 minutos, sin ayuda"** no está medido con una persona. En el navegador de prueba el recorrido completo son menos de 20 toques.

| Paso | Qué hace la persona | Con qué se construye |
|---|---|---|
| **1. Elige tu zona** | Toca "Usar mi ubicación" o busca su barrio | `ubicar` (ya existe) |
| **2. Entiende tu nivel** | Ve su nivel de hoy explicado en palabras simples y qué significa cada uno de los 4 niveles | `/api/alerta` (ya existe) |
| **3. Arma tu plan familiar** | Responde 4 preguntas con botones: quiénes viven contigo, punto de reunión, mochila y contactos. Recibe su plan | Plantillas con `data/que_hacer.json`. **Sin IA**: así nunca falla |
| **4. Activa los avisos** | Abre Telegram con un toque (o escanea el QR) y confirma "Ya activé los avisos" | Enlace `t.me/<bot>?start=<sector>` y QR (ya existen) |
| **5. Aprende a reportar** | Hace una práctica con una foto de ejemplo. No se envía nada | Modo práctica nuevo |

**Reglas de diseño**

- Una sola acción por pantalla y botones de al menos 44 px.
- Barra de avance siempre visible: "2 de 5 pasos listos".
- El avance se guarda en el navegador: se puede parar y retomar.
- Cada paso tiene el botón "Escuchar".
- Frases de menos de 20 palabras y sin términos técnicos.
- Al terminar: "Tu preparación está completa", con "Enviar mi plan por WhatsApp" y "Volver a Mi zona".
- No se guardan nombres ni teléfonos. El plan vive en el celular de la persona.

**Dónde aparece:** la bienvenida lleva a los 5 pasos, y Mi zona muestra la tarjeta "Tu preparación: 2 de 5".

**Listo cuando:** una persona que nunca vio la app completa los 5 pasos en menos de 5 minutos, sin ayuda.

**Si falta tiempo:** se reduce al paso 3 (el plan familiar), que es el que más aporta.

---

## 9. Bloque D · Resto de la interfaz (imprescindibles 4, 6, 7 y 8)

Se mantienen los colores y las letras actuales. Pensar primero en el celular. Navegación con barra inferior: **Mi zona · Copiloto · Comunidad · Mapa**. Si Comunidad no entra, la pestaña se oculta.

**Estado (13 dic): hecho.** La bienvenida, la simulación guiada, el reporte guiado y el mapa de tres interruptores están en la app. Cada punto de abajo dice cómo quedó y en qué se apartó del plan. Probado con las pruebas automáticas y en un navegador de prueba (celular y 1280 px, español e inglés, letra enorme); el reporte, con Google, la IA y Telegram simulados. Ya está en el enlace público (servidor actualizado el 13 dic) y ahí se recorrió a tamaño de celular sin errores. Falta verlo en un celular de verdad.

### 4 · Bienvenida

- Se muestra solo la primera vez.
- Una pantalla: qué es VIGÍA en tres líneas, selector de idioma y el botón "Empezar".
- Enlace a la simulación para quien quiere ver cómo funciona antes.

**Cómo quedó (13 dic):** es una ventana sobre Mi zona (`bienvenida()` en `web/prepara.js`). "Empezar" lleva al paso 1 de "Prepárate"; "Saltar" deja a la persona en Mi zona; el enlace abre la simulación de Yaku. La ventana sale solo a quien llega sin zona guardada y sin un enlace a un sector o a una vista (`?sector=`, `#mapa`…). Quien recibe el enlace de un familiar ve directamente la zona y, arriba, un saludo corto de primera vez ("VIGÍA te dice el nivel de alerta de esta zona…", con "Prepárate en 5 pasos" y "Entendido"), que no tapa nada (`saludo()`, desde el 13 dic en la tarde). Que ya se vio queda en el navegador (`vigia_bienvenida`). Al volver de la página de inicio de sesión no sale ninguna de las dos.

### 6 · Simulación guiada "Revive el ciclón Yaku"

- Un solo botón reemplaza la lista de fechas.
- 5 momentos con "Anterior" y "Siguiente": lluvia prevista → aviso del SENAMHI → un vecino envía una foto → el aviso llega aguas abajo → qué habría cambiado.
- Usa los datos que ya están: `pronostico_marzo_2023.json` y `avisos_marzo_2023.json`. La lluvia y los avisos son reales; los reportes de vecinos son recreados y se dice.
- Franja amarilla fija "Simulación · Salir".
- Es el guion de la demo del video.

**Cómo quedó (13 dic)** (`web/yaku.js`, `web/yaku.css`, `app/simulacion.py`, `GET /api/simulacion/yaku`):

- Un botón en la barra ("Ciclón Yaku"; en celular, "Yaku") reemplaza la lista de fechas. También se entra desde la bienvenida.
- La guía tiene cinco momentos, cada uno con su día: **1 · lluvia** (8 mar: 15,6 mm, ya sobre el umbral, 4 días antes de los huaicos), **2 · aviso** (12 mar: aviso rojo del SENAMHI y los pasos oficiales), **3 · foto** (13 mar: el reporte de un vecino), **4 · aguas abajo** (13 mar: los sectores por donde sigue el cauce, con sus km, y el mensaje tal como llega por Telegram) y **5 · balance** (18 mar).
- Una línea de tiempo de los 14 días (lluvia, umbral, color del aviso y días con huaicos) deja abrir cualquier día, también como tabla.
- Cada momento pone su día en toda la página: se puede plegar la guía para ver Mi zona o el mapa de ese día y volver con "Volver a la guía". "Salir" regresa a hoy.
- **Qué es real y qué no, dicho en pantalla:** la lluvia (GFS a 48 h) y el aviso meteorológico del SENAMHI son los de esos días. El reporte del vecino, su "foto" (un dibujo) y el mensaje están **recreados** y rotulados así: salen de aplicar las reglas de hoy de "la quebrada avisa". El SENAMHI no conserva el aviso de quebradas de 2023.
- **El momento 5 no esconde el fallo:** 10 días seguidos con la alerta subida, 6 de los 7 días con huaicos cubiertos, y el 18 de marzo (sin aviso y 12,0 mm) con la frase "VIGÍA no lo habría anticipado".
- No llama a Gemini, no escribe en la base y no envía nada por Telegram (`pruebas/test_yaku.py`).

Lo que NO quedó como decía el plan: no hay reproducción automática (se avanza con "Siguiente"); el mensaje de Telegram del momento 4 sale en español también con la web en inglés, porque es el texto literal del bot; y la demo "con dos celulares" del video sigue siendo el reporte de verdad en modo Repetición (`/repeticion 13`), no esta guía.

### 7 · Reporte guiado

- Tres pasos con una acción cada uno: foto, ubicación y enviar.
- Gemini revisa la foto, como hoy. Las reglas no cambian: fotos reenviadas o capturas no avisan a nadie, y si el modelo falla tampoco.
- Al final, una pantalla que explica qué pasó con el reporte.

**Cómo quedó (13 dic)** (`web/reportar.js`, `web/reportar.css`):

- Un paso por pantalla: **Foto → Lugar → Enviar**, con "Paso 2 de 3", barra de avance y "Escuchar". "Siguiente" aparece cuando el paso está hecho. Un error lleva al paso que lo arregla (foto muy pesada o de un tipo que no sirve, al 1; lugar que el servidor no acepta, al 2; sesión vencida, al 3).
- La sesión de Google va dentro del paso "Enviar", no antes de empezar. Sin `GOOGLE_CLIENT_ID` la web sigue mandando a Telegram.
- La pantalla final dice el nivel escrito y "Qué pasó con tu reporte": si la IA revisó la foto, en qué cauce cayó, si se avisó a alguien y que la foto no se guardó.
- El aviso "Si estás en peligro, no te quedes a tomar fotos" con el 115, 116 y 105 está en los tres pasos.
- **Modo práctica** (`REPORTAR.practicar`, lo usa el paso 5 de "Prepárate"): los mismos tres pasos con el rótulo "Práctica · no se envía nada", un dibujo propio (`web/ejemplo-reporte.svg`) y un lugar de ejemplo. No pide cámara, ubicación ni sesión, y no hace ningún pedido al servidor.
- Las reglas del servidor no cambiaron (`app/reportes_web.py`, `app/avisos.py`).
- Falta probarlo con Google, Gemini y Telegram de verdad, y con la cámara de un celular.

### 8 · Mapa simplificado

- Tres interruptores: riesgo (sectores coloreados), reportes y espacios abiertos.
- Las capas técnicas pasan a la página "Cómo funciona".

**Cómo quedó (13 dic)** (panel "Capas" de `web/index.html`): arriba, tres interruptores grandes con una línea que explica cada uno: **Riesgo por sector**, **Reportes de vecinos** y **Espacios abiertos**. Los lugares (colegios, salud, refugios) y los cauces están plegados en "Más capas". Apagar "Riesgo por sector" quita el color de los sectores y su leyenda; los bordes quedan para poder tocarlos.

**Las capas técnicas se mudaron a "Cómo funciona"** (13 dic en la tarde): la página explica cada una (índice del modelo por píxel, zonas y huaicos del INGEMMET, ejemplos del modelo y satélite) en la parte "Las capas técnicas del mapa", y su enlace "Abrir el mapa con las capas técnicas" (`/?capas=tecnicas#mapa`) es lo único que las muestra en el panel. Sin ese enlace, el panel solo dice dónde están. Siguen siendo capas del mapa, porque necesitan el mapa para verse.

### Para todo el bloque

- Cada texto nuevo necesita su traducción en `web/textos-en.js`: hay una prueba automática que lo revisa.
- Nunca escribir "evacúa", ni prometer tiempos de llegada, ni decir que un lugar es seguro.
- El nivel va siempre escrito, no solo en color.

---

## 10. Bloque E · Voz con Polly (imprescindible 9)

**Estado (12 dic): hecho.** `app/voz.py` y `POST /api/voz`, probados con Polly de verdad desde la PC y desde el servidor. Cómo quedó:

- Voz `Lupe` en español y `Amy` (inglés británico) con la página en inglés.
- El audio se guarda en `audios/<voz>/<hash del texto>.mp3`. El de la respuesta a una pregunta escrita no se guarda: no se repite y puede nombrar el lugar por el que alguien preguntó.
- Topes para cuidar el gasto: 15 lecturas por minuto por persona, 6000 caracteres por lectura y 200 000 caracteres nuevos por día.
- "Escuchar" está en Mi zona, en cada respuesta del copiloto y en la ficha de cada sector. Falta ponerlo en los 5 pasos cuando existan (Bloque C).
- No probado: el audio en un celular de verdad. En iPhone un sonido solo arranca dentro de un toque; el código lo tiene previsto, pero nadie lo oyó todavía.

Lo que pedía el plan:

- Endpoint nuevo `/api/voz`: recibe un texto, pide el audio a Polly y lo devuelve en MP3.
- Voz `Lupe`, español de EE. UU., con `Engine="standard"` (en Ohio no hay neuronales).
- Cada audio se guarda en S3 (`audios/`) con el hash del texto, para no pedirlo dos veces.
- Si Polly falla, se usa la voz del navegador, que ya existe en `web/comun.js`.
- El botón "Escuchar" está en Mi zona, en los 5 pasos y en cada respuesta del copiloto.
- Toma 1 a 2 horas y suma un servicio de AWS a la arquitectura.

**Lista de accesibilidad (opcional 14, si hay tiempo)**

- [x] Todo se puede usar solo con el teclado, y el foco se ve.
- [x] Letra grande y alto contraste funcionan en las pantallas nuevas (los ajustes ya existen).
- [x] Ninguna información depende solo del color.
- [x] Botones e íconos con nombre para lectores de pantalla.
- [x] La página sigue usable con la pantalla ampliada al 200 %.

**Avance (13 dic):** revisado en las pantallas nuevas (Prepárate, simulación y reporte guiado) con un navegador de prueba, no con personas:

- **Teclado:** los 5 pasos y la práctica de reporte se completan sin ratón; al cambiar de paso el foco queda en el paso nuevo; en la simulación, Tab recorre todo y las flechas cambian de momento. Escape cierra el reporte; la guía de la simulación se cierra con "Salir".
- **Letra enorme y alto contraste:** sin desborde horizontal ni botones cortados en celular (390 px). Los botones miden 44 px o más de alto (el "Salir" de la franja amarilla se ve de 30 px, pero su zona táctil es de 46).
- **Color:** el nivel va siempre escrito; en la línea de tiempo de la simulación cada día lleva la letra del aviso, la frase "pasa el umbral" y una tabla; los pasos hechos llevan una marca y la palabra "listo" para el lector de pantalla.
- **Nombres:** ningún botón ni enlace sin nombre y ninguna imagen sin texto alternativo. Falta oírlo con un lector de pantalla de verdad.
- **200 %:** no había desborde horizontal y todo se alcanzaba, pero en una ventana baja (1280 × 800 ampliada al 200 %, que equivale a 640 × 400) la barra de arriba y las de abajo dejaban poco alto para el contenido. Se arregló el 13 dic por la noche (párrafo siguiente).

**Avance (13 dic, noche):** el punto del 200 % y un repaso con teclado de lo nuevo del día (Comunidad, Mi cuenta, la lista de la mochila, los campos del plan, el saludo corto y las cinco pestañas). Todo con un navegador de prueba (Edge) y con Cognito, Google y Telegram simulados; no con personas.

- **200 % (ventana de 640 × 400):** la barra pasa a una sola fila y las barras de abajo se hacen más bajas. El contenido tenía 240 px de alto (60 %) y ahora tiene 306 (77 %); en simulación, de 168 (42 %) a 267 (67 %); el mapa, de 182 a 260 (65 %). En el copiloto el cuadro para escribir quedaba cortado: ahora se ve entero. Con letra enorme, 283 px (71 %). Sin desborde horizontal, los 115 / 116 / 105 siempre a la vista, y las ventanas (ajustes, elegir zona, Mi cuenta, reportar, bienvenida) caben y se cierran con Escape; la guía de Yaku también cabe y se cierra con "Salir".
- **Más ampliado todavía (320 × 256):** se puede usar, pero justo: el contenido pasa de 56 px (22 %) a 120 (47 %) y el mapa queda en 74 px. La guía de Yaku y la hoja del mapa ya no se cortan.
- **Celular echado (844 × 390):** la columna de la navegación se cortaba ("Mapa" a medias y "Cómo funciona" fuera de la pantalla). Ahora cabe entera.
- **Tamaños normales:** vueltos a medir después de los cambios (390 × 844, 761, 820, 1024, 1280 y 1440 px; letra normal y enorme; hoy y simulación; las cinco vistas): la barra y la navegación miden lo mismo que antes. Las reglas nuevas solo actúan con 480 px de alto o menos (520 en pantalla ancha).
- **Teclado en lo nuevo:** Tab llega a todo y en orden, Enter y Espacio activan, el foco se ve y Escape cierra Mi cuenta. Se arregló que el foco se perdía al repintar: al confirmar un reporte en Comunidad, al guardar o quitar un lugar, al cerrar la ventana de Mi cuenta, con "Anterior" y "Cambiar mis respuestas" del plan y con "Entendido" del saludo. En los campos del plan el foco casi no se notaba: ahora se marca con la línea y el fondo celestes (y con contorno en alto contraste).
- **Nombres, color y tamaño en lo nuevo:** ningún botón, enlace ni campo sin nombre; el nivel de cada lugar y el "Sin verificar" de Comunidad van escritos; "Yo también lo veo", los lugares y los artículos de la mochila dicen si están marcados; el resultado se anuncia al lector de pantalla. En celular (390 px) con letra enorme y alto contraste, botones de 44 px o más y sin desborde.
- **Lo que vigilan las pruebas:** `pruebas/test_accesibilidad.py` (8 pruebas) lee el código y avisa si se quitan estas reglas. No abre un navegador.
- **Falta:** oírlo con un lector de pantalla de verdad (TalkBack, VoiceOver o NVDA), probarlo con personas y en un celular de verdad, y la pantalla de inicio de sesión de Cognito, que no es nuestra. El 200 % se midió achicando la ventana, que es lo que hace el navegador al ampliar; no con el zoom de un celular.

---

## 11. Bloque F · Publicación en AWS (imprescindible 10)

Conviene publicar **el sábado**, aunque la interfaz no esté terminada. Después solo se actualiza.

**Estado (12 dic): publicada en https://d1dojy03jfet5w.cloudfront.net.** La creó Claude desde la PC de Jessica, con su autorización. Cómo actualizar la app, subir las claves, ver los registros y apagar el servidor está en [`docs/aws.md`](docs/aws.md). Lo que NO quedó como dicen los pasos de abajo:

- El puerto 80 nunca estuvo abierto a todo internet: se creó ya limitado a CloudFront.
- El rol `vigia-ec2` tiene menos permisos que la política de 11.1: del bucket solo toca `audios/`, no tiene DynamoDB y no crea grupos de registros (el grupo `/vigia/app` se creó aparte).
- Docker, la memoria de intercambio y la imagen se instalaron solos en el primer arranque de la instancia, no a mano.
- Las claves no van con `--env-file`: van en `~/vigia.env`, que el contenedor lee como su `.env`, y la de Earth Engine en `~/earth-engine.json`. El comando está en `scripts/desplegar.sh`.
- Se agregó: IMDSv2 obligatorio, disco cifrado, créditos de CPU en modo standard, las cabeceras de seguridad de CloudFront y el límite por persona con la dirección que pone CloudFront (`app/red.py`).

**Falta, y lo hacen Jessica y Eduardo:**

- [x] Subir las claves al servidor (`docs/aws.md`, "Las claves del servidor"). Hecho el 12 dic por Jessica: la pregunta escrita con Gemini responde y el bot está encendido en el servidor (no encenderlo en una PC con el mismo token).
- [x] La clave de Earth Engine para el servidor (hecho el 12 dic: el servidor baja el pronóstico de lluvia solo). Va en un archivo aparte (`~/earth-engine.json`), que se sube una sola vez y no se pierde al volver a subir el `.env` (`docs/aws.md`).
- [x] Confirmar la suscripción del correo de la alarma (hecho el 12 dic).
- [x] Agregar la dirección de CloudFront en el cliente de Google, para el inicio de sesión al reportar (hecho el 12 dic: el botón de Google ya se dibuja en la web publicada). Falta que alguien inicie sesión y mande una foto de verdad.
- [ ] Probar desde un celular con datos móviles.

Con el toolkit conectado (sección 5.6), los pasos 11.1, 11.2, 11.4 y 11.5 se le pueden pedir al agente, uno por uno. Los valores son los mismos que aparecen aquí.

### 11.1 Rol de la instancia

IAM → *Roles* → *Create role* → servicio EC2 → nombre `vigia-ec2`. Agregar esta política (cambiar `BUCKET`):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {"Sid": "S3", "Effect": "Allow",
     "Action": ["s3:GetObject", "s3:PutObject", "s3:ListBucket"],
     "Resource": ["arn:aws:s3:::BUCKET", "arn:aws:s3:::BUCKET/*"]},
    {"Sid": "Voz", "Effect": "Allow", "Action": ["polly:SynthesizeSpeech"], "Resource": "*"},
    {"Sid": "Registros", "Effect": "Allow",
     "Action": ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"], "Resource": "*"},
    {"Sid": "Comunidad", "Effect": "Allow",
     "Action": ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:Query"],
     "Resource": "*"}
  ]
}
```

Si la consola ofrece crear el rol automáticamente, aceptarlo y agregarle esta política.

### 11.2 Instancia EC2

- [x] Ubuntu Server 24.04, tipo **`t3.small`**, disco de 20 GB.
- [x] Par de claves `vigia-key` (se descarga un archivo `.pem`; guardarlo fuera del repo).
- [x] Rol: `vigia-ec2`.
- [x] En *Advanced details*: **Metadata response hop limit = 2**. Sin esto, el contenedor no puede usar el rol y Polly falla.
- [x] Grupo de seguridad `vigia-sg`: puerto 22 solo desde "My IP"; puerto 80 abierto por ahora (se cierra en 11.4).
- [x] Reservar una **Elastic IP** y asociarla a la instancia.

Si `t3.small` no arranca por cupo, probar `t3.micro`.

### 11.3 Instalar y encender

Desde PowerShell:

```powershell
icacls .\vigia-key.pem /inheritance:r /grant:r "$($env:USERNAME):(R)"
ssh -i .\vigia-key.pem ubuntu@<IP>
```

En el servidor:

```bash
sudo apt-get update && sudo apt-get install -y docker.io git
sudo usermod -aG docker ubuntu && exit        # vuelve a entrar con ssh
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
git clone https://github.com/jessicasb20/VIGIA.git vigia && cd vigia
nano .env        # pega las variables del servidor, sin claves de AWS
docker build -t vigia .
docker run -d --name vigia --restart unless-stopped -p 80:8000 \
  --env-file .env -v vigia-datos:/data \
  --log-driver awslogs --log-opt awslogs-region=us-east-2 \
  --log-opt awslogs-group=/vigia/app --log-opt awslogs-create-group=true vigia
```

Guardar el comando `docker run` en `scripts/desplegar.sh`. Para actualizar después:

```bash
cd ~/vigia && git pull && docker build -t vigia . && docker rm -f vigia && bash scripts/desplegar.sh
```

La base de datos vive en el volumen `vigia-datos` y no se borra al actualizar. En el `.env` del servidor van `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN` y `EE_SERVICE_ACCOUNT_JSON` en una sola línea (la clave la tiene Eduardo; se pasa por un canal privado).

### 11.4 CloudFront (HTTPS)

| Campo | Valor |
|---|---|
| Origen | El nombre DNS público de la instancia (`ec2-...us-east-2.compute.amazonaws.com`) |
| Protocolo hacia el origen | Solo HTTP, puerto 80 |
| Tiempo de respuesta del origen | 60 segundos |
| Protocolo del visitante | Redirigir HTTP a HTTPS |
| Métodos permitidos | GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE |
| Política de caché | `CachingDisabled` |
| Política de pedidos al origen | `AllViewerExceptHostHeader` |
| WAF | No activar |
| Precio | Pago por uso |

Tarda unos 10 minutos. La dirección queda como `https://dxxxxxxxx.cloudfront.net`.

Después:

- [x] En `vigia-sg`, cambiar el puerto 80 para que solo acepte la lista `com.amazonaws.global.cloudfront.origin-facing`.
- [x] Agregar la dirección de CloudFront en "Orígenes autorizados de JavaScript" del identificador de Google (para el inicio de sesión al reportar).
- [ ] Probar desde un celular con datos móviles: `/api/salud`, Mi zona, una pregunta al copiloto, "Escuchar" y el bot.

### 11.5 CloudWatch

- [x] Grupo de registros `/vigia/app`: retención de 7 días.
- [x] Alarma `StatusCheckFailed` de la instancia con aviso por correo (tema de SNS).

**Listo cuando:** el enlace abre con candado desde otro celular, Mi zona y el copiloto funcionan, el bot contesta y los registros se ven en CloudWatch.

---

## 12. Opcionales (se decide el domingo a las 18:00)

| N.º | Opcional | Tiempo | Qué aporta |
|---|---|---|---|
| 11 | Comunidad | 4 a 5 h | Lo más visible, y suma S3 y DynamoDB |
| 12 | Quechua en prueba | 2 a 3 h | Llega a más vecinos |
| 13 | Cuentas con Cognito | 4 a 5 h | "Mis lugares". Es el más largo |
| 14 | Lista de accesibilidad | 1 a 2 h | Sección 10 |

Entre las 18:00 y las 23:00 del domingo caben uno o dos.

**Lo que entró (decisión de Jessica, 13 dic):** los opcionales 11, 13 y 14, y de "solo si sobra tiempo", el micrófono del copiloto. No entraron el quechua (opcional 12: no hubo quien revisara los textos críticos) ni la línea de tiempo de avisos oficiales (hoy solo se guarda el aviso vigente, no su historial).

### 11 · Comunidad

- Pestaña con los reportes de la quebrada del usuario: tipo, zona, hace cuánto, lo que dijo la revisión automática y la etiqueta "Sin verificar".
- Botones **"Yo también lo veo"** y **"Ya pasó"**, una vez por persona. Dos confirmaciones de personas distintas en 30 minutos activan la alerta comunitaria, con las reglas de `app/avisos.py`.
- **DynamoDB**, tabla `vigia-comunidad`: una fila por publicación y una por confirmación.
- **S3:** la foto se guarda en `fotos/`, en privado, y se muestra con un enlace temporal. Regla del bucket: borrar las fotos a los 7 días.
- Quien publica aparece como "Vecino de Pedregal Alto", sin nombre.
- Funciona con el inicio de sesión con Google que ya existe.
- **Privacidad:** hoy la web dice que las fotos no se guardan. Si entra Comunidad, ese texto cambia: se guardan 7 días.

**Estado (13 dic): hecha y activa en el servidor.** La tabla `vigia-comunidad` y la regla de 7 días del bucket se crearon el 13 dic, con la autorización de Jessica, y el servidor ya guarda ahí. En una PC, sin esas variables, funciona con la base SQLite y sin guardar fotos.

Cómo quedó (`app/comunidad.py`, `web/comunidad.js`, `web/comunidad.css`, `pruebas/test_comunidad.py`):

- **Pestaña "Comunidad"** (`#comunidad`): los reportes aceptados de huaico o inundación de las últimas 24 h, primero los de la zona elegida y los que bajan hacia ella, y después el resto del distrito. En simulación, solo los de ese día.
- **Cada tarjeta:** tipo, "Sin verificar" siempre, hace cuánto, "Vecino de <zona>", lo que vio la revisión automática, los dos contadores y "Ver foto" si se guardó.
- **Confirmar:** "Yo también lo veo" y "Ya pasó", una vez por persona, con la cuenta de VIGÍA o la sesión de Google de esa pestaña. Quien reportó no puede dar "lo veo" a su propio reporte.
- **Regla** (`avisos.procesar_confirmacion`): dos "lo veo" de personas distintas, y distintas de quien reportó, en 30 minutos dan alerta comunitaria. No se repite antes de 20 minutos, va solo a la misma quebrada, respeta la fecha simulada y no avisa a quien confirma. Dos "Ya pasó" lo dicen en la tarjeta y no envían nada.
- **API:** `GET /api/comunidad?sector_id=&fecha=`, `POST /api/comunidad/{id}/confirmar` (40 por hora por IP) y `GET /api/comunidad/{id}/foto` (enlace de 10 minutos).
- **Dónde se guarda:** DynamoDB si existe `TABLA_COMUNIDAD` (`pk` = `REP#<id>`; `sk` = `PUB` o `CONF#<tipo>#<persona>`; se borran solas a los 7 días con el atributo `caduca`); si no, dos tablas en SQLite. Las fotos, solo con `FOTOS_COMUNIDAD=1`: `fotos/<fecha>/<id>.jpg`, de 1280 px y sin metadatos.
- **No usa Gemini** (lo vigila su prueba). El reporte web se publica al guardarse; los de Telegram, la primera vez que alguien abre Comunidad.

Lo que NO quedó como decía el plan: muestra los reportes de todo el distrito (los de la quebrada del usuario van primero), no solo los de su quebrada. La misma persona con Google y con cuenta de VIGÍA cuenta como dos. El aviso dice "3 vecinos reportaron" (quien reportó más los dos que confirman), porque reutiliza el texto que ya existía. Dos confirmaciones disparan la alerta aunque la foto original fuera de gravedad baja.

Probado con AWS de verdad (13 dic): publicar con foto, abrir la foto por su enlace temporal, dos "Yo también lo veo" (alerta comunitaria) y dos "Ya pasó", con Google, la revisión de la foto y Telegram simulados; y, desde dentro del servidor, que su rol puede hacer eso y que AWS le niega lo demás.

No probado: un reporte de verdad (con Gemini) publicado en Comunidad desde el servidor; Telegram de verdad; que la regla borre la foto al séptimo día; un celular.

### 12 · Quechua en prueba

- Diccionario `web/textos-qu.js`, igual que el de inglés. Un primer borrador se puede generar con Gemini.
- **Los textos críticos** (los 4 niveles, los números de emergencia, "aléjate del cauce") solo se publican en quechua si los revisó una persona que lo hable. Si no, se quedan en español.
- Etiqueta visible: "traducción en prueba".
- No hay voz en quechua: el botón "Escuchar" se oculta en ese idioma.

### 13 · Cuentas con Cognito

- Grupo de usuarios de Cognito con Google como proveedor. En Google Cloud hay que crear un identificador con la dirección de retorno de Cognito (lo hace Eduardo).
- La web manda a la pantalla de inicio de sesión de Cognito y recibe el token. El backend lo verifica con las llaves públicas del grupo.
- "Mis lugares" (casa, trabajo, colegio): tabla `vigia-lugares` en DynamoDB.

**Estado (13 dic): hecho y activo en el servidor.** El grupo de usuarios `vigia-usuarios` y la tabla `vigia-lugares` se crearon el 13 dic, con la autorización de Jessica, y la web publicada ya muestra "Mi cuenta". En una PC, sin las variables `COGNITO_*`, la web no muestra nada de cuentas.

Para qué sirve una cuenta (la duda de Jessica: "¿para qué es, si el usuario no tiene un perfil?"): ahora sí hay perfil. La persona guarda sus lugares y ve el nivel de hoy de cada uno en cualquier celular; y con esa misma sesión confirma reportes en Comunidad y reporta sin identificarse cada vez. Sin cuenta, VIGÍA funciona igual que siempre.

Cómo quedó (`app/cuentas.py`, `web/cuenta.js`, `web/cuenta.css`, `pruebas/test_cuentas.py`):

- **Entrar:** correo y contraseña en la pantalla de inicio de sesión de Cognito (en español o inglés). La web usa el flujo de código con PKCE, sin secreto; la sesión queda en el navegador y se renueva sola.
- **El backend** comprueba el ID token con las llaves públicas del grupo (firma, emisor, cliente, que sea un ID token y que no haya vencido). De la persona guarda solo un número sacado de su identificador; el correo queda en Cognito.
- **Mis lugares:** casa, trabajo, colegio, familia y otro. En Mi zona salen arriba, con el nivel de hoy escrito; un toque cambia de zona. `GET /api/mis_lugares`, `PUT` y `DELETE /api/mis_lugares/{clave}`. En DynamoDB si existe `TABLA_LUGARES`; si no, en SQLite.
- **Mi cuenta** (tarjeta en Mi zona y fila en Ajustes): el correo, los lugares, qué se guarda, cerrar sesión y borrar la cuenta con sus datos (`DELETE /api/cuenta` y `DeleteUser` de Cognito).

Lo que NO quedó como decía el plan: **se entra con correo y contraseña, no con Google** (decisión de Jessica, 13 dic: "correo ahora, Google después"). Google aparecerá en la misma pantalla cuando Jessica o Eduardo lo configuren en la consola de Cognito; los pasos están en `docs/aws.md`. El secreto del cliente de Google no pasa por Claude ni por el repositorio.

Probado con Cognito y DynamoDB de verdad (13 dic), en una PC y en el enlace público, con un usuario de prueba que se borró al terminar: entrar por la pantalla de Cognito (en español), guardar y quitar lugares, renovar la sesión, cerrar sesión, volver a entrar y borrar la cuenta.

No probado: crear la cuenta con un correo de verdad (que llegue el código) y recuperar la contraseña; un celular; dos pestañas renovando la sesión a la vez. La pantalla de Cognito tiene su estilo de fábrica y no lleva el nombre de VIGÍA (se cambia en la consola, gratis).

### Solo si sobra tiempo

- **Hablarle al copiloto:** reconocimiento de voz del navegador (`SpeechRecognition`, idioma `es-PE`). Funciona en Chrome, Edge y Android; si el navegador no lo tiene, el micrófono se oculta.
  **Hecho (13 dic, a pedido de Jessica):** un micrófono junto a "Enviar" dicta la pregunta en el cuadro (`es-PE`; `en-GB` con la página en inglés). No la envía solo: la persona revisa el texto y toca "Enviar", para no gastar Gemini con una frase mal entendida. Pide no decir el nombre ni el teléfono, deja de escuchar al enviar o al cambiar de pestaña y calla la lectura en voz alta mientras escucha. El audio nunca pasa por VIGÍA; el navegador puede enviarlo a su fabricante para reconocerlo, y "Cómo funciona" lo dice.
  Probado con un reconocedor de voz simulado (el navegador de prueba no tiene micrófono): dictar, conservar lo ya escrito, sin permiso, sin oír nada, detener, inglés, letra enorme, teclado y navegador sin dictado. Con el reconocedor de verdad del Edge de prueba (sin voz humana) también responde: sin permiso lo dice, y con permiso escucha y termina. No probado: hablando de verdad, en Chrome, en un celular Android y en iPhone.
- **Línea de tiempo de avisos oficiales** dentro de Comunidad.

---

## 13. Calendario

| Cuándo | Jessica | Eduardo |
|---|---|---|
| **Antes de empezar** | Prueba de Polly, invitación y presupuesto en AWS, repo nuevo y limpieza, y conectar el toolkit (sección 5) | Aceptar invitaciones. Escribir `scripts/ee_grilla.py` y exportar la grilla |
| **Sáb 12 · mañana** | Mi zona: estructura y datos reales | Notebook de SageMaker: entrenamiento, validación y riesgo por sector |
| **Sáb 12 · tarde** | Mi zona: la cadena "¿De dónde sale esto?". Copiloto como pestaña | Resultados a `sectores.geojson` y métricas. Rol, EC2 y CloudFront |
| **Sáb 12 · noche** | Copiloto: botones sin IA y tarjetas | Endpoints `/api/mi_zona` y `/api/voz` con Polly. Respaldo si Gemini falla |
| **Sáb 12 · 22:00** | **Control:** el enlace público funciona, el riesgo sale de SageMaker y Mi zona muestra datos reales | |
| **Nota del 12 dic** | El Bloque A completo (grilla, notebook de SageMaker y resultados en la app) quedó hecho en la madrugada del sábado desde la PC de Jessica. Las tareas de Eduardo de "Antes de empezar" (la grilla), sábado en la mañana (notebook) y la primera mitad de la tarde (resultados) ya no hacen falta: puede empezar por el rol, EC2 y CloudFront | Primero `git pull`: bajan `data/grilla.csv`, `data/sagemaker/` y el cuaderno |
| **Nota del 12 dic (tarde)** | El Bloque B completo (Mi zona, la cadena, el copiloto con botones sin IA, las tarjetas, `/api/mi_zona` y el respaldo si Gemini falla) quedó hecho desde la PC de Jessica | De la noche del sábado solo le queda `/api/voz` con Polly (Bloque E), además del rol, EC2 y CloudFront. Primero `git pull` |
| **Nota del 12 dic (tarde, 2)** | `/api/voz` con Polly (Bloque E) y la publicación en AWS (Bloque F: rol, EC2, CloudFront y CloudWatch) también quedaron hechos desde la PC de Jessica. El control de las 22:00 ya se cumple | Le queda pasar la clave de Earth Engine para el servidor (`docs/aws.md`) y hacer `git pull` antes de seguir |
| **Nota del 13 dic** | Los Bloques C y D completos (5 pasos, plan familiar, bienvenida, simulación guiada, reporte guiado, mapa de tres interruptores y sus traducciones) quedaron hechos el domingo en la tarde desde la PC de Jessica. Las filas del domingo de abajo ya están cumplidas, menos la decisión de las 18:00 | Primero `git pull`. Le queda probar el enlace en 2 celulares y el bot (lunes) |
| **Dom 13 · mañana** | 5 pasos: estructura, avance guardado y plan familiar | Simulación guiada |
| **Dom 13 · tarde** | 5 pasos: avisos y práctica de reporte. Bienvenida | Reporte guiado, mapa de 3 capas, página "Cómo funciona", CloudWatch, traducciones al inglés |
| **Dom 13 · 18:00** | **Decisión:** qué opcionales entran (sección 12) | |
| **Dom 13 · 18:00 a 23:00** | Opcional elegido o pulir Mi zona | Opcional elegido o pruebas |
| **Dom 13 · 23:00** | **Se congela el código.** Desde aquí solo errores graves | |
| **Lun 14 · 09:00 a 11:00** | Prueba con una persona que nunca vio la app. Corregir solo lo grave | Probar el enlace en 2 celulares y el bot |
| **Lun 14 · 11:00 a 13:00** | README y capturas | Diagrama de arquitectura |
| **Lun 14 · 14:00 a 19:00** | Grabar y editar el video | Apoyo en la grabación y revisión final |
| **Lun 14 · 19:00 a 20:00** | **Entregar** | Verificar los tres enlaces desde otra red |

---

## 14. Entrega

### README (en español)

**Estado (13 dic, noche):** el README ya sigue este esquema completo y tiene sus capturas (`docs/capturas/`: Mi zona, copiloto, "Prepárate", la simulación de Yaku y el mapa, tomadas del enlace público). Queda repasarlo el lunes contra la lista final de abajo.

1. La frase de la sección 2 y el enlace de la demo.
2. El problema: la predicción existe, pero como un número o un mapa técnico que el vecino no entiende.
3. Cómo funciona: el modelo predice, VIGÍA lo traduce y los vecinos se avisan. Con capturas de Mi zona, el copiloto y los 5 pasos.
4. El modelo en SageMaker: datos, validación espacial, métricas, límites y el enlace al cuaderno ejecutado.
5. Arquitectura: el diagrama y la tabla de servicios de AWS con para qué se usa cada uno. Gemini aparece como API externa, con su motivo.
6. Privacidad y uso responsable.
7. Cómo correrlo en tu PC y cómo desplegarlo (`docs/aws.md`).
8. Fuentes de datos con su atribución (OpenStreetMap, INGEMMET, SENAMHI, Copernicus, GHSL, CHIRPS, MERIT Hydro, HydroSHEDS, JRC).
9. Equipo.

### Video (4:30)

| Tiempo | Contenido |
|---|---|
| 0:00 a 0:30 | El problema: los huaicos de 2017 y 2023, y predicciones que llegan como números que casi nadie sabe leer |
| 0:30 a 1:00 | La idea: una predicción convertida en una recomendación clara |
| 1:00 a 2:30 | Demo: Mi zona (del índice a las 3 acciones) → una pregunta al copiloto con "Escuchar" → el plan familiar → la simulación de Yaku con dos celulares |
| 2:30 a 4:00 | AWS: el notebook de SageMaker entrenando y sus métricas; cómo el resultado llega a la app por S3; Polly; el diagrama con EC2, CloudFront y CloudWatch; Gemini como API externa |
| 4:00 a 4:30 | Impacto, límites y siguiente paso |

- Grabar con OBS. Subir a YouTube como "No listado".
- No mostrar el `.env`, tokens ni la consola de facturación.
- Usar fotos propias o con licencia libre, nunca de noticias.
- Medir la duración del archivo final: tiene que ser menor a 5:00.

### Lista final antes de enviar

- [ ] El enlace de la demo abre desde un celular con datos móviles.
- [ ] El repo es público y el README se ve bien en GitHub.
- [ ] El cuaderno ejecutado de SageMaker está en el repo.
- [ ] El video dura menos de 5 minutos y el enlace abre sin iniciar sesión.
- [ ] En el formulario de entrega están **los dos** integrantes y el **Reto 1**.
- [ ] El README ya no tiene nada marcado como pendiente que sí esté hecho, y el enlace de la demo está puesto.

---

## 15. Riesgos y plan B

| Riesgo | Señal | Plan B |
|---|---|---|
| SageMaker deja de funcionar | La instancia no enciende el sábado | Reintentar y revisar el error. Si no vuelve: pasar al Reto 3 (Impacto social), que no exige SageMaker, con los 5 pasos como centro |
| Polly no funciona | La prueba de la sección 5.2 falla | Voz del navegador |
| EC2 no arranca por cupo | Error al lanzar `t3.small` | Probar `t3.micro` |
| El contenedor no puede usar el rol | Error de credenciales en los registros | Revisar que el *hop limit* sea 2 |
| Gemini saturado o sin cupo diario | Errores 503 o 429 | Los botones, Mi zona y los 5 pasos no usan Gemini. La pregunta libre responde con datos y lo avisa |
| CloudFront corta respuestas largas | Error 504 en el chat | Tiempo de respuesta del origen en 60 s |
| La interfaz no se termina | Domingo 18:00 sin los 5 pasos | Aplicar el orden de recorte |

**Orden de recorte si falta tiempo** (de lo primero que se suelta a lo último):

1. Cognito, quechua y la lista de accesibilidad.
2. Comunidad.
3. Los 5 pasos se reducen al plan familiar.
4. Tarjetas del copiloto (queda el texto).
5. Bienvenida completa (queda una ventana simple para elegir zona).
6. Simulación guiada (queda un botón que salta al 13 de marzo de 2023).

**Nunca se sueltan:** el modelo en SageMaker, Mi zona, el copiloto, el enlace público y el video.

---

## 16. Después de la entrega

- La demo queda encendida al menos hasta el **17 dic**.
- Cada día encendido cuesta unos 0,70 USD de créditos.
- Para dejar de gastar: detener la instancia EC2 y la del notebook, liberar la Elastic IP (cobra aunque no se use) y desactivar la distribución de CloudFront.
- La cuenta gratuita termina a los 6 meses o cuando se acaben los créditos. Para mantener VIGÍA en línea después hace falta pasar a plan de pago.
- Si algún día la cuenta recibe cupo de Bedrock, el copiloto puede pasar de Gemini a Bedrock sin cambiar el resto.

---

## 17. Enlaces de referencia

- Servicios disponibles en el registro nuevo de AWS: https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html
- Invitar a un integrante: https://docs.aws.amazon.com/accounts/latest/reference/invite-team-members.html
- Instancias EC2 de la cuenta gratuita: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-free-tier-usage.html
- Voces de Polly: https://docs.aws.amazon.com/polly/latest/dg/available-voices.html
- Cupos de Bedrock (por si cambia): https://docs.aws.amazon.com/bedrock/latest/userguide/quotas-runtime.html

---

## 18. En qué se diferencia VIGÍA de lo que ya existe

Para el criterio de Innovación: va en el README y en el video. Comprobado en diciembre de 2026 con una búsqueda en fuentes públicas (una sola pasada; los enlaces van al lado).

- **SILVIA (SENAMHI):** "Sistema de Monitoreo de Movimientos en Masa Potenciales generados por Lluvias Intensas". Emite el aviso de posible activación de quebradas, vigente 24 horas, que se consulta en la [web del SENAMHI](https://www.senamhi.gob.pe/?p=aviso-activacion-quebrada) ([Caretas, 4 nov 2026](https://caretas.pe/sociedad/senamhi-asi-funciona-silvia-el-sistema-que-permite-anticipar-la-activacion-de-quebradas-en-peru/)). VIGÍA lo usa como fuente. No encontramos app ni notificaciones, pero no lo buscamos a fondo: no afirmar que no existen.
- **Geoquebradas (MINAM):** mapa público que estima el impacto a nivel nacional, regional, provincial y distrital a partir del aviso del SENAMHI. Está a disposición de autoridades regionales y municipales, y también de la ciudadanía ([El Peruano, 23 feb 2026](https://elperuano.pe/noticia/289779-geoquebradas-la-herramienta-digital-del-minam-para-ubicar-zonas-de-alto-riesgo-ante-huaicos)). Se presentó en junio de 2024 ([Andina](https://andina.pe/agencia/noticia-geoquebradas-para-sirve-plataforma-digital-del-minam-ante-activacion-quebradas-990767.aspx)). Ninguna fuente menciona un asistente ni avisos a vecinos. VIGÍA baja a 44 sectores y responde preguntas.
- **SISMATE:** alertas del Estado por difusión celular (y SMS) a los celulares de la zona que define el INDECI, de una sola vía ([RM 896-2021-MTC](https://busquedas.elperuano.pe/dispositivo/NL/1992554-1)). No es "a todos los celulares".
- **Yape "Reporta tu emergencia"** (10 nov 2026, dentro del botón "Siempre Listos"): reportes ciudadanos que van a la comisión del Fenómeno El Niño del Midagri y, cuando corresponde, al INDECI ([El Peruano](https://elperuano.pe/noticia/308731-midagri-y-yape-se-unen-para-que-ciudadanos-reporten-emergencias-ante-fenomeno-el-nino)). Nada indica que los vecinos reciban algo de vuelta. En VIGÍA el aviso vuelve a los vecinos aguas abajo.
- **Algo parecido a los avisos entre vecinos de la misma quebrada:** no encontramos ningún servicio peruano que reenvíe el reporte de un vecino a los de aguas abajo. Lo más cercano es AylluDamos (PCM, 2019; Trujillo y Chiclayo), que recoge reportes para las autoridades. Decirlo como "no encontramos ningún servicio que...", nunca como "no existe": viene de una sola búsqueda.
