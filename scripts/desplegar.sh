#!/usr/bin/env bash
# Enciende VIGÍA en el servidor de AWS (la web y, si hay token, el bot). Se corre DENTRO del servidor,
# desde la carpeta del repositorio. Los pasos completos están en docs/aws.md.
#
#   Primera vez o después de un cambio:
#     cd ~/vigia && git pull && docker build -t vigia . && bash scripts/desplegar.sh
#
# Las claves NO están en el repositorio. En el servidor son dos archivos, que se suben por separado
# (docs/aws.md, "Las claves del servidor"):
#   ~/vigia.env           el .env de una PC, tal cual (Gemini, Telegram, Google...). El contenedor lo lee como su .env.
#   ~/earth-engine.json   la clave de la cuenta de servicio de Earth Engine. Se sube una sola vez y no se pierde
#                         al volver a subir el .env.
# Sin ellos la web funciona igual, pero sin pregunta escrita, sin fotos, sin bot y sin pronóstico de lluvia.
# Las credenciales de AWS no van en ningún archivo: salen del rol de la instancia.
#
# Lo que NO es secreto y solo vale en el servidor (las tablas de DynamoDB, las cuentas de Cognito) sí está en
# el repositorio: scripts/servidor.env. Manda sobre lo que diga ~/vigia.env.
set -euo pipefail

CLAVES="$HOME/vigia.env"
CLAVE_EE="$HOME/earth-engine.json"
[ -f "$CLAVES" ] || touch "$CLAVES"         # si no existiera, Docker crearía una carpeta con ese nombre
chmod 600 "$CLAVES"

# Earth Engine: la clave va al contenedor en una variable (en base64, una sola línea), no dentro de la imagen.
opciones_ee=()
hay_ee=no
if [ -s "$CLAVE_EE" ]; then
  chmod 600 "$CLAVE_EE"
  opciones_ee=(-e "EE_SERVICE_ACCOUNT_JSON=$(base64 -w0 "$CLAVE_EE")")
  hay_ee=sí
elif grep -q '^EE_SERVICE_ACCOUNT_JSON=.' "$CLAVES"; then
  hay_ee=sí                                 # también vale si viene dentro de vigia.env
fi

# Los valores del servidor que no son secretos (Comunidad y cuentas)
SERVIDOR="$(dirname "$0")/servidor.env"
opciones_servidor=()
if [ -f "$SERVIDOR" ]; then opciones_servidor=(--env-file "$SERVIDOR"); fi

docker rm -f vigia 2>/dev/null || true      # apaga la versión anterior; la base de datos queda en el volumen

docker run -d --name vigia --restart unless-stopped -p 80:8000 \
  -v "$CLAVES:/app/.env:ro" \
  -v vigia-datos:/data \
  -e AWS_REGION=us-east-2 \
  -e VIGIA_TRAS_CLOUDFRONT=1 \
  "${opciones_ee[@]}" \
  "${opciones_servidor[@]}" \
  --log-driver awslogs --log-opt awslogs-region=us-east-2 --log-opt awslogs-group=/vigia/app \
  vigia > /dev/null

# Provisional: sin la clave de Earth Engine el servidor no puede bajar el pronóstico de lluvia.
# Si alguien dejó una copia en ~/pronostico.json (docs/aws.md), se usa esa. Con la clave puesta, se ignora.
if [ "$hay_ee" = no ] && [ -f "$HOME/pronostico.json" ]; then
  docker cp -q "$HOME/pronostico.json" vigia:/app/data/pronostico.json
  docker exec -u root vigia chown vigia:vigia /app/data/pronostico.json
  echo "Pronóstico de lluvia: se usa la copia de ~/pronostico.json."
fi

# Qué claves encontró (solo dice si están; nunca muestra su valor)
esta() { grep -q "^$1=." "$CLAVES" && echo sí || echo NO; }
echo "Claves: Gemini $(esta GEMINI_API_KEY) · Telegram $(esta TELEGRAM_BOT_TOKEN) · Google $(esta GOOGLE_CLIENT_ID) · Earth Engine $([ "$hay_ee" = sí ] && echo sí || echo NO)"
puesto() { [ -f "$SERVIDOR" ] && grep -q "^$1=." "$SERVIDOR" && echo sí || echo NO; }
echo "Servidor: Comunidad en DynamoDB $(puesto TABLA_COMUNIDAD) · fotos 7 días $(puesto FOTOS_COMUNIDAD) · cuentas (Cognito) $(puesto COGNITO_POOL_ID) · Mis lugares en DynamoDB $(puesto TABLA_LUGARES)"
[ "$hay_ee" = sí ] || echo "AVISO: falta la clave de Earth Engine (~/earth-engine.json). Sin ella no se baja el pronóstico de lluvia."

sleep 6
if curl -fsS http://localhost/api/salud > /dev/null; then
  curl -fsS http://localhost/api/datos > /dev/null || true    # pide ya el aviso del SENAMHI y el pronóstico
  echo "VIGÍA está en marcha."
else
  echo "VIGÍA no respondió. Mira el motivo con: docker logs --tail 40 vigia" >&2
  exit 1
fi
