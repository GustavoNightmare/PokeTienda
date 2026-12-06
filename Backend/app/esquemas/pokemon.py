from pydantic import Field, StrictBool, field_validator

from app.esquemas.comun import EsquemaEntrada, EsquemaSalida, Texto

RUTA_IMAGEN = r"^(/|https?://)\S+$"


class PokemonDatos(EsquemaEntrada):
    nombre: Texto(2, 60)
    tipos: list[Texto(1, 40)] = Field(min_length=1, max_length=2)
    precio: int = Field(strict=True, ge=1, le=1_000_000)
    stock: int = Field(strict=True, ge=0, le=100_000)
    imagen: Texto(2, 500, RUTA_IMAGEN)
    descripcion: Texto(5, 240)
    ilustracion: Texto(1, 40, r"^[a-z0-9-]+$") | None = None

    @field_validator("tipos")
    @classmethod
    def tipos_sin_repetir(cls, tipos: list[str]) -> list[str]:
        if len({t.lower() for t in tipos}) != len(tipos):
            raise ValueError("No repitas el mismo tipo dos veces.")
        return tipos


class PokemonCrear(PokemonDatos):
    id: int = Field(strict=True, ge=1, le=9999)


class PokemonActualizar(PokemonDatos):
    pass


class AjusteStock(EsquemaEntrada):
    delta: int = Field(strict=True, ge=-1000, le=1000)

    @field_validator("delta")
    @classmethod
    def distinto_de_cero(cls, delta: int) -> int:
        if delta == 0:
            raise ValueError("El ajuste de stock no puede ser 0.")
        return delta


class CambioEstado(EsquemaEntrada):
    activo: StrictBool


class PokemonSalida(EsquemaSalida):
    id: int
    nombre: str
    tipos: list[str]
    precio: int
    stock: int
    ilustracion: str
    imagen: str
    descripcion: str
    activo: bool
