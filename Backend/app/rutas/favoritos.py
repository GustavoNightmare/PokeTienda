from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert

from app.dependencias import SesionBD, UsuarioActual
from app.esquemas.comun import Error
from app.esquemas.pokemon import PokemonSalida
from app.modelos import Favorito, Pokemon

router = APIRouter(prefix="/api/favoritos", tags=["Favoritos"])


@router.get("", response_model=list[PokemonSalida], summary="Mis Pokémon favoritos (los más recientes primero)")
def listar(sesion: SesionBD, usuario: UsuarioActual) -> list[Pokemon]:
    return list(sesion.scalars(
        select(Pokemon)
        .join(Favorito, Favorito.pokemon_id == Pokemon.id)
        .where(Favorito.usuario_id == usuario.id, Pokemon.activo.is_(True))
        .order_by(Favorito.creado_en.desc(), Pokemon.id)
    ))


@router.put(
    "/{pokemon_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={404: {"model": Error}},
    summary="Marcar como favorito (si ya lo era, no cambia nada)",
)
def agregar(pokemon_id: int, sesion: SesionBD, usuario: UsuarioActual) -> Response:
    pokemon = sesion.get(Pokemon, pokemon_id)
    if pokemon is None or not pokemon.activo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"El Pokémon #{pokemon_id} no existe en el catálogo.")
    # ON CONFLICT DO NOTHING: dos clics seguidos o dos pestañas no generan error ni duplicados.
    sesion.execute(insert(Favorito).values(usuario_id=usuario.id, pokemon_id=pokemon_id).on_conflict_do_nothing())
    sesion.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{pokemon_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Quitar de favoritos")
def quitar(pokemon_id: int, sesion: SesionBD, usuario: UsuarioActual) -> Response:
    sesion.execute(delete(Favorito).where(Favorito.usuario_id == usuario.id, Favorito.pokemon_id == pokemon_id))
    sesion.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
