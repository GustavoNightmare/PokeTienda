from pydantic import field_validator

from app.esquemas.comun import NOMBRE_PERSONA, EsquemaEntrada, EsquemaSalida, Texto

COLOR_HEX = r"^#[0-9A-Fa-f]{6}$"
COLOR_POR_DEFECTO = "#A8A77A"


class CategoriaEntrada(EsquemaEntrada):
    nombre: Texto(2, 40, NOMBRE_PERSONA)
    color: Texto(7, 7, COLOR_HEX) | None = None

    @field_validator("color")
    @classmethod
    def mayusculas(cls, color: str | None) -> str | None:
        return color.upper() if color else None


class CategoriaSalida(EsquemaSalida):
    id: int
    nombre: str
    color: str = COLOR_POR_DEFECTO
    cantidad_pokemons: int = 0
