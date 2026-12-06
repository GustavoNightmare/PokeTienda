from app.configuracion import configuracion
from app.esquemas.comun import EsquemaSalida
from app.esquemas.pokemon import PokemonSalida
from app.modelos import PokemonAdquirido


class ItemInventarioSalida(EsquemaSalida):
    pokemon_id: int
    cantidad: int
    ultima_compra: str
    pokemon: PokemonSalida

    @classmethod
    def desde_modelo(cls, item: PokemonAdquirido) -> "ItemInventarioSalida":
        return cls(
            pokemon_id=item.pokemon_id,
            cantidad=item.cantidad,
            ultima_compra=item.ultima_compra.astimezone(configuracion.zona).date().isoformat(),
            pokemon=PokemonSalida.model_validate(item.pokemon),
        )
