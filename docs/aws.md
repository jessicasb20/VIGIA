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
| Rol de IAM | `vigia-ec2` | Permiso del servidor: Polly, la carpeta `audios/` del bucket y los registros. Nada más | Gratis |
| Grupo de seguridad | `vigia-sg` | Puerto 80 solo desde CloudFront; puerto 22 solo desde la PC de quien administra | Gratis |
| Par de claves | `vigia-key` | Entrar al servidor por SSH. El archivo `.pem` está en la PC de Jessica, fuera del repositorio | Gratis |
| Grupo de registros | `/vigia/app` | Lo que imprime la app. Se borra a los 7 días | Centavos |
| Alarma y tema de avisos | `vigia-servidor-caido`, `vigia-alarmas` | Correo si el servidor deja de pasar las comprobaciones de EC2 | Centavos |
| Amazon Polly | (no es un recurso) | Voz del botón "Escuchar". Tope de 200 000 letras nuevas por día | Centavos |
| Bucket de S3 | `VIGIA_BUCKET` | Ya existía. La app guarda ahí los audios (`audios/`) | Centavos |

En total, unos 0,70 USD al día (cerca de 20 USD al mes) mientras el servidor esté encendido.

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

Las claves (Gemini, Telegram, Earth Engine) no están en el repositorio. En el servidor van en un archivo, `~/vigia.env`, con el mismo formato que `.env`. Mientras no esté, la web funciona, pero sin la pregunta escrita con Gemini, sin revisar fotos y sin bot.

1. Copia tu `.env` como `.env.servidor` (git lo ignora, igual que `.env`):

   ```powershell
   Copy-Item .env .env.servidor
   ```

2. Si tienes el archivo `.json` de la cuenta de servicio de Earth Engine (lo creó Eduardo), agrégalo en una línea. Guarda el archivo FUERA de la carpeta del repositorio (por ejemplo en `C:\Users\<tu usuario>\claves\`). Estos comandos lo agregan sin mostrar la clave; el primero asegura que la línea nueva no quede pegada a la última de tu `.env`:

   ```powershell
   Add-Content .env.servidor ""
   "EE_SERVICE_ACCOUNT_JSON=" + [Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\claves\earth-engine.json")) | Add-Content .env.servidor
   ```

   Si Eduardo ya no tiene el archivo, crea una clave nueva: consola de Google Cloud → IAM y administración → Cuentas de servicio → (la cuenta de Earth Engine) → Claves → Agregar clave → Crear clave nueva → JSON. Se pasa por un canal privado (WhatsApp como documento, o un archivo de Drive compartido solo con la otra persona), nunca por git.

3. Súbelo y reinicia la app:

   ```powershell
   scp -i $HOME\.ssh\vigia-key.pem .env.servidor ubuntu@${ip}:vigia.env
   ssh -i $HOME\.ssh\vigia-key.pem ubuntu@$ip "cd vigia && bash scripts/desplegar.sh"
   ```

Ojo con el bot: un token de Telegram no puede escuchar en dos lugares. Si el servidor tiene tu token, no corras `bot/bot.py` en tu PC con ese mismo token (plan, sección 5.5).

Después de subir las claves, agregar la dirección pública en "Orígenes autorizados de JavaScript" del cliente de Google (consola de Google Cloud), para que funcione el inicio de sesión al reportar con foto.

## El pronóstico de lluvia mientras no esté la clave de Earth Engine

Sin `EE_SERVICE_ACCOUNT_JSON` el servidor no puede bajar el pronóstico y "Mi zona" diría que faltan datos. Solución provisional: copiar el pronóstico de una PC. Vale hasta que termina el periodo de 48 horas que cubre.

```powershell
uv run python -m app.actualizar --forzar
scp -i $HOME\.ssh\vigia-key.pem data\pronostico.json ubuntu@${ip}:pronostico.json
ssh -i $HOME\.ssh\vigia-key.pem ubuntu@$ip "cd vigia && bash scripts/desplegar.sh"
```

`scripts/desplegar.sh` mete esa copia en el contenedor solo si el servidor todavía no tiene la clave de Earth Engine. Con la clave puesta, el servidor baja el pronóstico solo cada 6 horas.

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
- **El rol tiene menos permisos que los del plan:** del bucket solo toca `audios/`, y no tiene DynamoDB (la sección Comunidad no existe). Si se agrega Comunidad, se amplía.
- **Las claves van en un archivo montado, no con `--env-file`:** así la app las lee igual que en las PCs (Docker no quita las comillas de un `--env-file`).
- **Créditos de CPU en modo "standard":** si un proceso se queda pegado al 100 %, el servidor se vuelve lento en vez de cobrar de más.
- **Detrás de CloudFront, el límite por persona usa la dirección que pone CloudFront** (`app/red.py`, variable `VIGIA_TRAS_CLOUDFRONT=1` que pone `desplegar.sh`).
- **CloudFront agrega cabeceras de seguridad** (`SecurityHeadersPolicy`) y no guarda nada en caché (`CachingDisabled`).

## Límites conocidos

- Entre CloudFront y el servidor el tráfico va por HTTP, sin cifrar ese tramo (así lo define el plan). Cifrarlo pide un dominio propio con certificado, o un "VPC origin" de CloudFront.
- No hay WAF ni registros de acceso de CloudFront: cuestan y el plan pide no activarlos. La protección contra abuso son los límites de la app (12 preguntas, 15 lecturas y 12 fotos por persona) y el tope diario de Polly.
- La alarma mira el servidor, no la app. Si el contenedor se cae, Docker lo vuelve a levantar solo (`--restart unless-stopped`), pero no llega correo.
- El puerto 22 está atado a una dirección de internet; si cambia, hay que actualizar la regla (ver "Entrar al servidor"). Más seguro sería entrar con Session Manager y cerrar el puerto 22.

## Borrar todo después de la entrega

En este orden, para no dejar nada cobrando: desactivar y borrar la distribución de CloudFront; terminar la instancia `vigia-web`; liberar la IP fija; borrar el grupo `vigia-sg`, el par de claves `vigia-key`, la alarma, el tema `vigia-alarmas`, el grupo de registros `/vigia/app` y el rol `vigia-ec2` con su perfil de instancia. El bucket y el notebook de SageMaker se deciden aparte.
