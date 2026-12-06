"""Formato consistente de errores: siempre {"detail": "mensaje en español"}."""

import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

log = logging.getLogger("poketienda")

ETIQUETAS = {
    "usuario": "El usuario", "contrasena": "La contraseña", "nombre": "El nombre", "correo": "El correo",
    "edad": "La edad", "precio": "El precio", "stock": "El stock", "imagen": "La imagen",
    "descripcion": "La descripción", "tipos": "Los tipos", "id": "El número de Pokédex", "delta": "El ajuste",
    "activo": "El estado", "cantidad": "La cantidad", "pokemonId": "El Pokémon", "items": "El carrito",
    "nombreDestinatario": "El nombre del destinatario", "telefono": "El teléfono", "ciudad": "La ciudad",
    "direccion": "La dirección", "notas": "Las notas", "claveIdempotencia": "La clave de la compra",
    "estado": "El estado", "datosEntrega": "Los datos de entrega", "ilustracion": "La ilustración",
}


def _mensaje(error: dict) -> str:
    campo = next((str(p) for p in reversed(error.get("loc", ())) if isinstance(p, str) and p not in ("body", "query", "path")), "")
    etiqueta = ETIQUETAS.get(campo, campo or "El dato")
    ctx = error.get("ctx") or {}
    tipo = error.get("type", "")
    textos = {
        "missing": "es obligatorio",
        "string_too_short": f"debe tener al menos {ctx.get('min_length')} caracteres",
        "string_too_long": f"no puede superar {ctx.get('max_length')} caracteres",
        "string_pattern_mismatch": "tiene un formato inválido",
        "greater_than_equal": f"debe ser mayor o igual a {ctx.get('ge')}",
        "greater_than": f"debe ser mayor que {ctx.get('gt')}",
        "less_than_equal": f"debe ser menor o igual a {ctx.get('le')}",
        "int_type": "debe ser un número entero",
        "int_parsing": "debe ser un número entero",
        "int_from_float": "debe ser un número entero",
        "bool_type": "debe ser verdadero o falso",
        "too_short": f"debe tener al menos {ctx.get('min_length')} elemento(s)",
        "too_long": f"no puede tener más de {ctx.get('max_length')} elemento(s)",
        "extra_forbidden": "no está permitido",
        "uuid_parsing": "debe ser un UUID válido",
        "uuid_type": "debe ser un UUID válido",
        "literal_error": f"debe ser uno de: {ctx.get('expected')}",
        "string_type": "debe ser un texto",
        "list_type": "debe ser una lista",
        "json_invalid": "no es un JSON válido",
        "value_error": str(error.get("msg", "")).removeprefix("Value error, "),
    }
    if tipo == "value_error":
        return "Ingresa un correo electrónico válido." if campo == "correo" else textos["value_error"]
    return f"{etiqueta} {textos.get(tipo, 'es inválido')}."


def registrar_manejadores(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def validacion(_: Request, exc: RequestValidationError) -> JSONResponse:
        errores = [_mensaje(e) for e in exc.errors()]
        return JSONResponse(
            status_code=422,
            content={"detail": errores[0] if errores else "Datos inválidos.", "errores": errores},
        )

    @app.exception_handler(IntegrityError)
    async def integridad(_: Request, exc: IntegrityError) -> JSONResponse:
        log.warning("Violación de integridad: %s", exc.orig)
        return JSONResponse(
            status_code=status.HTTP_409_CONFLICT,
            content={"detail": "La operación entra en conflicto con datos existentes."},
        )

    @app.exception_handler(Exception)
    async def inesperado(_: Request, exc: Exception) -> JSONResponse:
        log.exception("Error no controlado", exc_info=exc)
        return JSONResponse(status_code=500, content={"detail": "Error interno del servidor."})
