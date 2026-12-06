from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select

from app.dependencias import SesionBD, UsuarioActual
from app.esquemas.comun import Error
from app.esquemas.inventario import CambioAcompanante, ItemInventarioSalida
from app.modelos import PokemonAdquirido, Usuario

router = APIRouter(prefix="/api/inventario", tags=["Inventario"])

MAX_ACOMPANANTES = 3


@router.get("", response_model=list[ItemInventarioSalida], summary="Pokémon adquiridos por el usuario autenticado")
def mi_inventario(sesion: SesionBD, usuario: UsuarioActual) -> list[ItemInventarioSalida]:
    items = sesion.scalars(
        select(PokemonAdquirido)
        .where(PokemonAdquirido.usuario_id == usuario.id)
        .order_by(PokemonAdquirido.ultima_compra.desc(), PokemonAdquirido.pokemon_id)
    )
    return [ItemInventarioSalida.desde_modelo(i) for i in items]


@router.put(
    "/{pokemon_id}/acompanante",
    response_model=ItemInventarioSalida,
    responses={404: {"model": Error}, 409: {"model": Error}},
    summary="Sacar o guardar un Pokémon como mascota que pasea por la tienda",
    description=f"Solo Pokémon que el usuario ya compró. Máximo {MAX_ACOMPANANTES} acompañantes a la vez.",
)
def cambiar_acompanante(
    pokemon_id: int, datos: CambioAcompanante, sesion: SesionBD, usuario: UsuarioActual
) -> ItemInventarioSalida:
    # Se bloquea la fila del usuario para que dos pestañas no superen el máximo al mismo tiempo.
    sesion.scalar(select(Usuario.id).where(Usuario.id == usuario.id).with_for_update())
    item = sesion.get(PokemonAdquirido, (usuario.id, pokemon_id))
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ese Pokémon no está en tu inventario.")
    if datos.activo and not item.acompanante:
        activos = sesion.scalar(
            select(func.count()).where(PokemonAdquirido.usuario_id == usuario.id, PokemonAdquirido.acompanante.is_(True))
        )
        if activos >= MAX_ACOMPANANTES:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                f"Ya tienes {MAX_ACOMPANANTES} Pokémon fuera de la Pokébola. Guarda uno antes de sacar otro.",
            )
    item.acompanante = datos.activo
    sesion.commit()
    sesion.refresh(item)
    return ItemInventarioSalida.desde_modelo(item)
