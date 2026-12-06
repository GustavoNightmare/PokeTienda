from app.configuracion import configuracion
from pydantic import StrictBool

from app.esquemas.comun import EsquemaEntrada, EsquemaSalida
from app.esquemas.pokemon import PokemonSalida
from app.modelos import PokemonAdquirido


class ItemInventarioSalida(EsquemaSalida):
    pokemon_id: int
    cantidad: int
    ultima_compra: str
    acompanante: bool = False
    pokemon: PokemonSalida

    @classmethod
    def desde_modelo(cls, item: PokemonAdquirido) -> "ItemInventarioSalida":
        return cls(
            pokemon_id=item.pokemon_id,
            cantidad=item.cantidad,
            ultima_compra=item.ultima_compra.astimezone(configuracion.zona).date().isoformat(),
            acompanante=bool(item.acompanante),
            pokemon=PokemonSalida.model_validate(item.pokemon),
        )


class CambioAcompanante(EsquemaEntrada):
    activo: StrictBool
