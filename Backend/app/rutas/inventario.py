from fastapi import APIRouter
from sqlalchemy import select

from app.dependencias import SesionBD, UsuarioActual
from app.esquemas.inventario import ItemInventarioSalida
from app.modelos import PokemonAdquirido

router = APIRouter(prefix="/api/inventario", tags=["Inventario"])


@router.get("", response_model=list[ItemInventarioSalida], summary="Pokémon adquiridos por el usuario autenticado")
def mi_inventario(sesion: SesionBD, usuario: UsuarioActual) -> list[ItemInventarioSalida]:
    items = sesion.scalars(
        select(PokemonAdquirido)
        .where(PokemonAdquirido.usuario_id == usuario.id)
        .order_by(PokemonAdquirido.ultima_compra.desc(), PokemonAdquirido.pokemon_id)
    )
    return [ItemInventarioSalida.desde_modelo(i) for i in items]
