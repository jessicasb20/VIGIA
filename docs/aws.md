# VIGÍA en AWS: cómo está publicada y cómo se actualiza

**Dirección pública:** https://d1dojy03jfet5w.cloudfront.net

Todo está en el proyecto "Bootcamp AWS", región `us-east-2` (Ohio), y se maneja con el perfil `bootcamp` de la AWS CLI. Los comandos de esta guía son para PowerShell, desde la carpeta del repositorio.

En este documento no se escriben números de cuenta, direcciones IP ni claves: el repositorio es público.

## Qué hay creado

Todos los recursos llevan la etiqueta `proyecto = vigia`.

| Recurso | Nombre | Para qué | Costo aproximado |
|---|---|---|---|
| Instancia EC2 `t3.small` | `vigia-web` | Corre el contenedor con la web y el bot. Ubuntu 24.04, disco cifrado de 20 GB | 0,55 USD al día |
| IP fija (Elastic IP) | `vigia-web` | Que la dirección del servidor no cambie al apagarlo y encenderlo | 0,12 USD al día |
| Distribución de CloudFront | `d1dojy03jfet5w.cloudfront.net` | Da el enlace `https` y es la única puerta de entrada a la web | Centavos |
| Rol de IAM | `vigia-ec2` | Permiso del servidor: Polly, las carpetas `audios/` y `fotos/` del bucket, las dos tablas de Comunidad y cuentas, y los registros. Nada más | Gratis |
| Grupo de seguridad | `vigia-sg` | Puerto 80 solo desde CloudFront; puerto 22 solo desde la PC de quien administra | Gratis |
| Par de claves | `vigia-key` | Entrar al servidor por SSH. El archivo `.pem` está en la PC de Jessica, fuera del repositorio | Gratis |
| Grupo de registros | `/vigia/app` | Lo que imprime la app. Se borra a los 7 días | Centavos |
| Alarma y tema de avisos | `vigia-servidor-caido`, `vigia-alarmas` | Correo si el servidor deja de pasar las comprobaciones de EC2 | Centavos |
| Amazon Polly | (no es un recurso) | Voz del botón "Escuchar". Tope de 200 000 letras nuevas por día | Centavos |
| Bucket de S3 | `VIGIA_BUCKET` | Ya existía. La app guarda ahí los audios (`audios/`) y, por 7 días, las fotos de Comunidad (`fotos/`) | Centavos |

En total, unos 0,70 USD al día (cerca de 20 USD al mes) mientras el servidor esté encendido.

## Comunidad y cuentas (creado el 13 dic)

**Estado (13 dic): creado, activo en el servidor y probado.** Jessica lo autorizó el 13 dic y Claude lo creó esa tarde con la AWS CLI. En una PC estos recursos no hacen falta: sin sus variables, Comunidad guarda en la base SQLite, las fotos no se guardan y la web no muestra nada de cuentas.

| Recurso | Nombre | Para qué | Costo aproximado |
|---|---|---|---|
| Tabla de DynamoDB (bajo demanda) | `vigia-comunidad` | Publicaciones y confirmaciones de Comunidad. Claves `pk` y `sk` (texto). Cada fila se borra sola a los 7 días (TTL en `caduca`) | Centavos o nada |
| Tabla de DynamoDB (bajo demanda) | `vigia-lugares` | "Mis lugares" de cada cuenta. Claves `pk` y `sk` (texto) | Centavos o nada |
| Regla de ciclo de vida del bucket | `vigia-fotos-7-dias` | Borra sola, a los 7 días, la foto de cada reporte aceptado (`fotos/`). No toca `audios/` ni el resto del bucket | Gratis |
| Grupo de usuarios de Cognito (nivel Essentials) | `vigia-usuarios` | Cuentas con correo y contraseña, con su pantalla de inicio de sesión | Gratis hasta 10 000 personas activas al mes |
| Política nueva del rol `vigia-ec2` | `vigia-ec2-comunidad` | `PutItem` y `Query` en `vigia-comunidad`; `Query`, `PutItem` y `DeleteItem` en `vigia-lugares`; `PutObject` y `GetObject` en `fotos/*`. Nada más. La política anterior (`vigia-ec2-app`) quedó igual | Gratis |

Del grupo de usuarios: se entra con el correo, el correo se verifica con un código y la contraseña pide 8 caracteres con letras y números. El cliente de la web (`vigia-web`) es público (sin secreto), con el flujo de código y PKCE, los alcances `openid`, `email` y `aws.cognito.signin.user.admin`, revocación de tokens y rotación del token de renovación. La sesión dura 60 minutos y se renueva sola hasta por 30 días. Las direcciones de retorno y de salida son la dirección pública y `http://localhost:8000/` y `http://localhost:8010/`, todas con la barra final. No se activó nada de pago (ni protección avanzada ni WAF) ni la verificación en dos pasos.

La pantalla de inicio de sesión es la de Cognito, con su estilo de fábrica, en español o en inglés. No lleva el nombre de VIGÍA: se puede cambiar gratis en la consola (Amazon Cognito → `vigia-usuarios` → *Inicio de sesión administrado*).

Sus identificadores están en [scripts/servidor.env](../scripts/servidor.env) (no son secretos: el navegador los recibe de `/api/cuenta/config`). `bash scripts/desplegar.sh` dice al final qué encontró: "Comunidad en DynamoDB sí · fotos 7 días sí · cuentas (Cognito) sí · Mis lugares en DynamoDB sí".

**Probado el 13 dic con los recursos de verdad**, en una PC y en la dirección pública, con un usuario de prueba que se borró al terminar:

- La cuenta completa: entrar por la pantalla de Cognito, guardar y quitar lugares, renovar la sesión (el token viejo deja de servir), cerrar sesión (el token revocado deja de servir), volver a entrar y borrar la cuenta.
- Comunidad (en una PC): publicar con foto, abrir la foto por su enlace temporal, dos "Yo también lo veo" y dos "Ya pasó". Google, la revisión de la foto y Telegram fueron simulados.
- Desde dentro del servidor: su rol puede publicar, confirmar, leer, guardar la foto y firmar su enlace, y AWS le niega lo demás (escribir fuera de `fotos/`, borrar una foto, leer `modelo/`, borrar o recorrer las tablas).

**No probado:** crear una cuenta con un correo de verdad (que llegue el código) y recuperar la contraseña; un reporte de verdad publicado en Comunidad desde el servidor; que la regla borre una foto al séptimo día; un celular.

Para ver cuántas cuentas hay (no muestra correos):

```powershell
$grupo = aws cognito-idp list-user-pools --max-results 20 --profile bootcamp --region us-east-2 --query "UserPools[?Name=='vigia-usuarios'].Id" --output text
aws cognito-idp list-users --user-pool-id $grupo --profile bootcamp --region us-east-2 --query "Users[].[UserStatus,UserCreateDate]" --output table
```

### Agregar "Entrar con Google" a las cuentas (después)

Lo hace Jessica o Eduardo en las consolas, porque necesita el secreto del cliente de Google, que no debe pasar por el chat, por un comando ni por el repositorio.

1. En Google Cloud (el proyecto del equipo) → *APIs y servicios* → *Credenciales* → el cliente web "VIGÍA": en **URIs de redireccionamiento autorizados** agregar `https://<COGNITO_DOMINIO>/oauth2/idpresponse` (el valor de `COGNITO_DOMINIO` está en `scripts/servidor.env`). Copiar el **ID de cliente** y el **secreto**.
2. En la consola de AWS → Amazon Cognito → `vigia-usuarios` → *Proveedores sociales y externos* → *Agregar un proveedor de identidad* → Google: pegar el ID de cliente y el secreto, alcances `openid email`, y asignar el atributo `email` de Google a `email`.
3. En el mismo grupo → *Clientes de aplicación* → el cliente de la web → *Páginas de inicio de sesión* → *Editar*: marcar **Google** además de "Grupo de usuarios de Cognito". Guardar.
4. Abrir la web, "Crear cuenta o entrar": la pantalla ya muestra el botón de Google. No hay que tocar el código.

Ojo: una persona que entra con Google y otra que se registró con el mismo correo y contraseña son dos cuentas distintas.

## Cómo llegan las visitas

```
Celular o PC --https--> CloudFront --http, puerto 80--> servidor EC2 --> contenedor Docker (web + bot)
```

- El servidor no acepta visitas directas: el puerto 80 solo deja entrar a CloudFront.
- La app corre con `scripts/desplegar.sh`. La base de datos (suscriptores y reportes) vive en el volumen `vigia-datos` y no se borra al actualizar.
- Las credenciales de AWS salen del rol de la instancia. No hay claves de AWS en ningún archivo.

## Entrar al servidor

```powershell
$ip = aws ec2 describe-addresses --profile bootcamp --region us-east-2 --filters Name=tag:proyecto,Values=vigia --query "Addresses[0].PublicIp" --output text
ssh -i $HOME\.ssh\vigia-key.pem ubuntu@$ip
```

Si `ssh` se queda esperando y falla con "Connection timed out", cambió la dirección de internet de la PC (pasa al reiniciar el módem o al usar otra red). Para dejar entrar a la dirección actual:

```powershell
$grupo = aws ec2 describe-security-groups --profile bootcamp --region us-east-2 --filters Name=group-name,Values=vigia-sg --query "SecurityGroups[0].GroupId" --output text
$mia = (Invoke-RestMethod https://checkip.amazonaws.com).Trim()
aws ec2 authorize-security-group-ingress --profile bootcamp --region us-east-2 --group-id $grupo --protocol tcp --port 22 --cidr "$mia/32"
```

Para que Eduardo entre desde su PC: Jessica le pasa el archivo `vigia-key.pem` por un canal privado (nunca por git) y él corre el bloque anterior con su sesión de AWS.

## Actualizar la app después de un `git push`

```powershell
ssh -i $HOME\.ssh\vigia-key.pem ubuntu@$ip "cd vigia && git pull && docker build -t vigia . && bash scripts/desplegar.sh"
```

Tarda entre 1 y 3 minutos. Al final debe decir "VIGÍA está en marcha."

## Las claves del servidor

Las claves no están en el repositorio. En el servidor son **dos archivos, que se suben por separado**:

| Archivo en el servidor | Qué es | Cuándo se sube |
|---|---|---|
| `~/vigia.env` | Tu `.env`, tal cual (Gemini, Telegram, Google) | Cada vez que cambies algo en tu `.env` |
| `~/earth-engine.json` | La clave de la cuenta de servicio de Earth Engine | Una sola vez. No se pierde al volver a subir el `.env` |

Sin `vigia.env` la web funciona, pero sin la pregunta escrita con Gemini, sin revisar fotos y sin bot. Sin `earth-engine.json` no se baja el pronóstico de lluvia y "Mi zona" dice que faltan datos.

**Subir el `.env`** (desde la carpeta del repositorio):

```powershell
scp -i $HOME\.ssh\vigia-key.pem .env ubuntu@${ip}:vigia.env
ssh -i $HOME\.ssh\vigia-key.pem ubuntu@$ip "cd vigia && bash scripts/desplegar.sh"
```

**Subir la clave de Earth Engine** (una vez). El archivo `.json` se guarda FUERA de la carpeta del repositorio, por ejemplo en `C:\Users\<tu usuario>\claves\earth-engine.json`:

```powershell
scp -i $HOME\.ssh\vigia-key.pem $HOME\claves\earth-engine.json ubuntu@${ip}:earth-engine.json
ssh -i $HOME\.ssh\vigia-key.pem ubuntu@$ip "cd vigia && bash scripts/desplegar.sh"
```

Al terminar, `desplegar.sh` dice qué claves encontró, sin mostrar su valor. Debe verse así:

```
Claves: Gemini sí · Telegram sí · Google sí · Earth Engine sí
VIGÍA está en marcha.
```

Si alguna dice "NO", falta esa línea en tu `.env` (o falta subir `earth-engine.json`).

Si Eduardo ya no tiene el archivo de Earth Engine, crea una clave nueva: consola de Google Cloud → IAM y administración → Cuentas de servicio → (la cuenta de Earth Engine) → Claves → Agregar clave → Crear clave nueva → JSON. Se pasa por un canal privado (WhatsApp como documento, o un archivo de Drive compartido solo con la otra persona), nunca por git.

Ojo con el bot: un token de Telegram no puede escuchar en dos lugares. Si el servidor tiene tu token, no corras `bot/bot.py` en tu PC con ese mismo token (plan, sección 5.5).

La dirección pública ya está registrada en "Orígenes autorizados de JavaScript" del cliente de Google (12 dic). Si cambia la dirección de CloudFront, hay que registrar la nueva.

## El pronóstico de lluvia mientras no esté la clave de Earth Engine

Sin `EE_SERVICE_ACCOUNT_JSON` el servidor no puede bajar el pronóstico y "Mi zona" diría que faltan datos. Solución provisional: copiar el pronóstico de una PC. Vale hasta que termina el periodo de 48 horas que cubre.

```powershell
uv run python -m app.actualizar --forzar
scp -i $HOME\.ssh\vigia-key.pem data\pronostico.json ubuntu@${ip}:pronostico.json
ssh -i $HOME\.ssh\vigia-key.pem ubuntu@$ip "cd vigia && bash scripts/desplegar.sh"
```

`scripts/desplegar.sh` mete esa copia en el contenedor solo si el servidor todavía no tiene la clave de Earth Engine. Con la clave puesta, el servidor baja el pronóstico solo cada 6 horas. Desde el 12 dic la clave está puesta, así que este apartado solo sirve si se pierde.

## Ver qué pasa

```powershell
# Lo que imprimió la app en la última hora
aws logs tail /vigia/app --since 1h --profile bootcamp --region us-east-2

# Estado del contenedor y memoria
ssh -i $HOME\.ssh\vigia-key.pem ubuntu@$ip "docker ps; docker stats --no-stream; free -m"
```

La app no guarda las direcciones de las visitas (`--no-access-log`), porque llevan la ubicación que consulta cada persona.

## Apagar y encender

Apagar el servidor deja de cobrar la instancia (0,50 USD al día). El disco y la IP fija siguen costando unos 0,17 USD al día.

```powershell
$id = aws ec2 describe-instances --profile bootcamp --region us-east-2 --filters Name=tag:Name,Values=vigia-web --query "Reservations[0].Instances[0].InstanceId" --output text
aws ec2 stop-instances --instance-ids $id --profile bootcamp --region us-east-2     # apagar
aws ec2 start-instances --instance-ids $id --profile bootcamp --region us-east-2    # encender
```

Al encender, la app arranca sola y la dirección pública es la misma. Al apagar llega un correo de la alarma: es lo esperado.

## Decisiones que conviene conocer

- **El servidor nunca tuvo el puerto 80 abierto a todo internet.** El plan lo abría al principio y lo cerraba después; se creó ya cerrado, solo para CloudFront.
- **El rol tiene menos permisos que los del plan:** del bucket solo toca `audios/` y `fotos/`, y de DynamoDB solo las acciones que la app usa en sus dos tablas. No puede borrar fotos ni recorrer las tablas (comprobado desde el servidor el 13 dic).
- **Las claves van en un archivo montado, no con `--env-file`:** así la app las lee igual que en las PCs (Docker no quita las comillas de un `--env-file`). Lo que no es secreto y solo vale en el servidor (tablas, Cognito) sí va con `--env-file`: es `scripts/servidor.env`, sin comillas, y manda sobre `~/vigia.env`.
- **Créditos de CPU en modo "standard":** si un proceso se queda pegado al 100 %, el servidor se vuelve lento en vez de cobrar de más.
- **Detrás de CloudFront, el límite por persona usa la dirección que pone CloudFront** (`app/red.py`, variable `VIGIA_TRAS_CLOUDFRONT=1` que pone `desplegar.sh`).
- **CloudFront agrega cabeceras de seguridad** (`SecurityHeadersPolicy`) y no guarda nada en caché (`CachingDisabled`).

## Límites conocidos

- Entre CloudFront y el servidor el tráfico va por HTTP, sin cifrar ese tramo (así lo define el plan). Cifrarlo pide un dominio propio con certificado, o un "VPC origin" de CloudFront.
- No hay WAF ni registros de acceso de CloudFront: cuestan y el plan pide no activarlos. La protección contra abuso son los límites de la app (12 preguntas, 15 lecturas y 12 fotos por persona) y el tope diario de Polly.
- Los correos de las cuentas (el código de verificación) salen del remitente de fábrica de Cognito, que manda 50 al día como mucho. Para más haría falta Amazon SES.
- La sesión de la cuenta se guarda en el navegador, como el resto de lo que recuerda la app. Para compensar, el token de renovación cambia en cada uso y se revoca al salir.
- La alarma mira el servidor, no la app. Si el contenedor se cae, Docker lo vuelve a levantar solo (`--restart unless-stopped`), pero no llega correo.
- El puerto 22 está atado a una dirección de internet; si cambia, hay que actualizar la regla (ver "Entrar al servidor"). Más seguro sería entrar con Session Manager y cerrar el puerto 22.

## Borrar todo después de la entrega

En este orden, para no dejar nada cobrando: desactivar y borrar la distribución de CloudFront; terminar la instancia `vigia-web`; liberar la IP fija; borrar el grupo `vigia-sg`, el par de claves `vigia-key`, la alarma, el tema `vigia-alarmas`, el grupo de registros `/vigia/app` y el rol `vigia-ec2` con su perfil de instancia. De Comunidad y cuentas: las tablas `vigia-comunidad` y `vigia-lugares` y el grupo de usuarios `vigia-usuarios` (primero se borra su dominio de inicio de sesión). El bucket (con su regla de 7 días) y el notebook de SageMaker se deciden aparte.
