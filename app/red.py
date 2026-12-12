"""De qué dirección IP viene un pedido. Se usa para los límites por persona (chat, voz y fotos)."""
import os

from fastapi import Request


def direccion_de(request: Request) -> str:
    """La dirección IP de quien pide.

    Publicado en AWS, las visitas llegan a través de CloudFront, que agrega la dirección real AL FINAL de la
    cabecera X-Forwarded-For. Lo que venga antes lo pudo escribir quien pide (para saltarse los límites), así
    que con VIGIA_TRAS_CLOUDFRONT=1 vale solo la última. En las PCs no hay proxy y vale la de la conexión.
    """
    reenviada = request.headers.get("x-forwarded-for", "")
    if (os.getenv("VIGIA_TRAS_CLOUDFRONT") or "").strip() == "1" and reenviada:
        return reenviada.split(",")[-1].strip()
    return request.client.host if request.client else "?"
