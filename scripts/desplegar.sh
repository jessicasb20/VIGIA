#!/usr/bin/env bash
# Enciende VIGÍA en el servidor de AWS (la web y, si hay token, el bot). Se corre DENTRO del servidor,
# desde la carpeta del repositorio. Los pasos completos están en docs/aws.md.
#
#   Primera vez o después de un cambio:
#     cd ~/vigia && git pull && docker build -t vigia . && bash scripts/desplegar.sh
#
# Las claves (Gemini, Telegram, Earth Engine) NO están en el repositorio: van en ~/vigia.env, un archivo con
# el mismo formato que .env que se copia al servidor por un canal privado (docs/aws.md, "Las claves").
# El contenedor lo lee como su .env. Sin ese archivo la web funciona igual, pero sin la pregunta escrita,
# sin fotos y sin bot. Las credenciales de AWS no van en ningún archivo: salen del rol de la instancia.
set -euo pipefail

CLAVES="$HOME/vigia.env"
[ -f "$CLAVES" ] || touch "$CLAVES"         # si no existiera, Docker crearía una carpeta con ese nombre
chmod 600 "$CLAVES"

docker rm -f vigia 2>/dev/null || true      # apaga la versión anterior; la base de datos queda en el volumen

docker run -d --name vigia --restart unless-stopped -p 80:8000 \
  -v "$CLAVES:/app/.env:ro" \
  -v vigia-datos:/data \
  -e AWS_REGION=us-east-2 \
  -e VIGIA_TRAS_CLOUDFRONT=1 \
  --log-driver awslogs --log-opt awslogs-region=us-east-2 --log-opt awslogs-group=/vigia/app \
  vigia

# Provisional: mientras el servidor no tenga la clave de Earth Engine no puede bajar el pronóstico de lluvia.
# Si alguien dejó una copia en ~/pronostico.json (docs/aws.md), se usa esa. Con la clave puesta, se ignora.
if [ -f "$HOME/pronostico.json" ] && ! grep -q '^EE_SERVICE_ACCOUNT_JSON=' "$CLAVES"; then
  docker cp -q "$HOME/pronostico.json" vigia:/app/data/pronostico.json
  docker exec -u root vigia chown vigia:vigia /app/data/pronostico.json
  echo "Pronóstico de lluvia: se usa la copia de ~/pronostico.json (falta la clave de Earth Engine)."
fi

sleep 6
if curl -fsS http://localhost/api/salud > /dev/null; then
  curl -fsS http://localhost/api/datos > /dev/null || true    # pide ya el aviso del SENAMHI (y el pronóstico, si hay clave)
  echo "VIGÍA está en marcha."
else
  echo "VIGÍA no respondió. Mira el motivo con: docker logs --tail 40 vigia" >&2
  exit 1
fi
