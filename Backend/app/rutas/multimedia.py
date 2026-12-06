"""Subida de imágenes, sprites animados y gritos para los Pokémon creados por el administrador."""

import uuid
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, HTTPException, UploadFile, status

from app.configuracion import configuracion
from app.dependencias import Administrador
from app.esquemas.comun import Error, EsquemaSalida

router = APIRouter(prefix="/api/multimedia", tags=["Multimedia (administrador)"])

CARPETA = Path(configuracion.carpeta_multimedia)
URL_PUBLICA = "/api/media"


class ArchivoSubido(EsquemaSalida):
    url: str
    tipo: Literal["imagen", "audio"]
    formato: str
    bytes: int


def detectar_formato(cabecera: bytes) -> tuple[str, str] | None:
    """Identifica el archivo por su contenido (firma), no por la extensión que manda el navegador."""
    if cabecera.startswith(b"\x89PNG\r\n\x1a\n"):
        return "imagen", "png"
    if cabecera[:6] in (b"GIF87a", b"GIF89a"):
        return "imagen", "gif"
    if cabecera.startswith(b"\xff\xd8\xff"):
        return "imagen", "jpg"
    if cabecera[:4] == b"RIFF" and cabecera[8:12] == b"WEBP":
        return "imagen", "webp"
    if cabecera.startswith(b"OggS"):
        return "audio", "ogg"
    if cabecera.startswith(b"ID3") or cabecera[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2"):
        return "audio", "mp3"
    if cabecera[:4] == b"RIFF" and cabecera[8:12] == b"WAVE":
        return "audio", "wav"
    return None


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=ArchivoSubido,
    responses={413: {"model": Error}, 415: {"model": Error}, 422: {"model": Error}},
    summary="Subir imagen, sprite animado o grito (administrador)",
    description=(
        "Acepta PNG, GIF (animado), JPG o WEBP hasta 3 MB, y OGG, MP3 o WAV hasta 1 MB. "
        "Devuelve la URL que se guarda en el Pokémon (imagen, spriteFrente, spriteEspalda, spriteShiny o grito)."
    ),
)
async def subir(archivo: UploadFile, _: Administrador) -> ArchivoSubido:
    limite = max(configuracion.max_bytes_imagen, configuracion.max_bytes_audio)
    contenido = await archivo.read(limite + 1)
    if not contenido:
        raise HTTPException(422, "El archivo está vacío.")
    formato = detectar_formato(contenido[:16])
    if formato is None:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            "Formato no permitido. Usa PNG, GIF, JPG o WEBP para imágenes y OGG, MP3 o WAV para gritos.",
        )
    tipo, extension = formato
    maximo = configuracion.max_bytes_imagen if tipo == "imagen" else configuracion.max_bytes_audio
    if len(contenido) > maximo:
        raise HTTPException(
            status.HTTP_413_CONTENT_TOO_LARGE,
            f"El archivo supera el máximo de {maximo // (1024 * 1024)} MB para {'imágenes' if tipo == 'imagen' else 'audio'}.",
        )
    CARPETA.mkdir(parents=True, exist_ok=True)
    nombre = f"{uuid.uuid4().hex}.{extension}"  # nombre generado: evita rutas maliciosas y choques
    (CARPETA / nombre).write_bytes(contenido)
    return ArchivoSubido(url=f"{URL_PUBLICA}/{nombre}", tipo=tipo, formato=extension, bytes=len(contenido))
