from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

# Mismas reglas que el frontend (validaciones-formulario.ts).
NOMBRE_PERSONA = r"^[\p{L}\p{M}]+(?:[ '\x{2019}-][\p{L}\p{M}]+)*$"
NOMBRE_USUARIO = r"^[a-zA-Z0-9_.-]{3,30}$"

EnteroEstricto = Annotated[int, Field(strict=True)]


def Texto(minimo: int = 0, maximo: int | None = None, patron: str | None = None):  # noqa: N802
    """Texto sin espacios sobrantes al inicio o al final."""
    return Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=minimo, max_length=maximo, pattern=patron)
    ]


class EsquemaSalida(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class EsquemaEntrada(BaseModel):
    # extra="forbid": rechaza campos no previstos (p. ej. alguien enviando "rol": "admin").
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


class Error(BaseModel):
    detail: str
