from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, Response, status
from sqlalchemy import exists, func, or_, select

from app.dependencias import Administrador, SesionBD, UsuarioOpcional
from app.esquemas.comun import Error
from app.esquemas.pokemon import AjusteStock, CambioEstado, PokemonActualizar, PokemonCrear, PokemonDatos, PokemonSalida
from app.modelos import Categoria, DetallePedido, Pokemon, PokemonAdquirido, PokemonCategoria

router = APIRouter(prefix="/api/pokemons", tags=["Pokémon (catálogo)"])

Orden = Literal["numero", "nombre", "precio-asc", "precio-desc"]


def _obtener(sesion: SesionBD, pokemon_id: int, bloquear: bool = False) -> Pokemon:
    consulta = select(Pokemon).where(Pokemon.id == pokemon_id)
    if bloquear:
        consulta = consulta.with_for_update().execution_options(populate_existing=True)
    pokemon = sesion.scalar(consulta)
    if pokemon is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"El Pokémon #{pokemon_id} no existe.")
    return pokemon


def _categorias(sesion: SesionBD, nombres: list[str]) -> list[Categoria]:
    encontradas = {
        c.nombre.lower(): c
        for c in sesion.scalars(select(Categoria).where(func.lower(Categoria.nombre).in_([n.lower() for n in nombres])))
    }
    faltantes = [n for n in nombres if n.lower() not in encontradas]
    if faltantes:
        raise HTTPException(422, f"La categoría {faltantes[0]} no existe. Créala primero en Categorías.")
    return [encontradas[n.lower()] for n in nombres]


def _aplicar(pokemon: Pokemon, datos: PokemonDatos, categorias: list[Categoria]) -> None:
    pokemon.nombre = datos.nombre
    pokemon.precio = datos.precio
    pokemon.stock = datos.stock
    pokemon.imagen = datos.imagen
    pokemon.descripcion = datos.descripcion
    pokemon.ilustracion = datos.ilustracion or pokemon.ilustracion or "generica"
    pokemon.sprite_frente = datos.sprite_frente
    pokemon.sprite_espalda = datos.sprite_espalda
    pokemon.sprite_shiny = datos.sprite_shiny
    pokemon.grito = datos.grito
    pokemon.asignar_categorias(categorias)


@router.get("", response_model=list[PokemonSalida], summary="Catálogo con búsqueda, filtros y orden")
def listar(
    sesion: SesionBD,
    usuario: UsuarioOpcional,
    busqueda: Annotated[str | None, Query(max_length=60, description="Nombre o número (#25)")] = None,
    tipo: Annotated[list[str] | None, Query(description="Uno o varios tipos; basta con coincidir uno")] = None,
    precio_min: Annotated[int | None, Query(alias="precioMin", ge=0)] = None,
    precio_max: Annotated[int | None, Query(alias="precioMax", ge=0)] = None,
    solo_disponibles: Annotated[bool, Query(alias="soloDisponibles")] = False,
    orden: Orden = "numero",
    incluir_inactivos: Annotated[bool, Query(alias="incluirInactivos", description="Solo administradores")] = False,
) -> list[Pokemon]:
    if incluir_inactivos and (usuario is None or usuario.rol != "admin"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Solo un administrador puede ver los Pokémon deshabilitados.")
    if precio_min is not None and precio_max is not None and precio_min > precio_max:
        raise HTTPException(422, "El precio mínimo no puede ser mayor que el máximo.")

    consulta = select(Pokemon)
    if not incluir_inactivos:
        consulta = consulta.where(Pokemon.activo.is_(True))
    if busqueda and (termino := busqueda.strip().lstrip("#")):
        patron = "%" + termino.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        condicion = Pokemon.nombre.ilike(patron, escape="\\")
        if termino.isdigit():
            condicion = or_(condicion, Pokemon.id == int(termino))
        consulta = consulta.where(condicion)
    if tipo:
        consulta = consulta.where(
            exists()
            .where(PokemonCategoria.pokemon_id == Pokemon.id)
            .where(PokemonCategoria.categoria_id == Categoria.id)
            .where(func.lower(Categoria.nombre).in_([t.lower() for t in tipo]))
        )
    if precio_min is not None:
        consulta = consulta.where(Pokemon.precio >= precio_min)
    if precio_max is not None:
        consulta = consulta.where(Pokemon.precio <= precio_max)
    if solo_disponibles:
        consulta = consulta.where(Pokemon.stock > 0)

    orden_sql = {
        "numero": [Pokemon.id],
        "nombre": [Pokemon.nombre, Pokemon.id],
        "precio-asc": [Pokemon.precio, Pokemon.id],
        "precio-desc": [Pokemon.precio.desc(), Pokemon.id],
    }[orden]
    return list(sesion.scalars(consulta.order_by(*orden_sql)))


@router.get("/{pokemon_id}", response_model=PokemonSalida, responses={404: {"model": Error}}, summary="Detalle de un Pokémon")
def obtener(pokemon_id: int, sesion: SesionBD, usuario: UsuarioOpcional) -> Pokemon:
    pokemon = _obtener(sesion, pokemon_id)
    if not pokemon.activo and (usuario is None or usuario.rol != "admin"):
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"El Pokémon #{pokemon_id} no está disponible.")
    return pokemon


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=PokemonSalida,
    responses={409: {"model": Error, "description": "Número de Pokédex repetido"}},
    summary="Crear Pokémon (administrador)",
)
def crear(datos: PokemonCrear, sesion: SesionBD, _: Administrador, response: Response) -> Pokemon:
    if sesion.get(Pokemon, datos.id) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Ya existe un Pokémon con el número #{datos.id}.")
    pokemon = Pokemon(id=datos.id, activo=True)
    _aplicar(pokemon, datos, _categorias(sesion, datos.tipos))
    sesion.add(pokemon)
    sesion.commit()
    response.headers["Location"] = f"/api/pokemons/{pokemon.id}"
    return pokemon


@router.put(
    "/{pokemon_id}",
    response_model=PokemonSalida,
    responses={404: {"model": Error}},
    summary="Editar Pokémon (administrador)",
)
def actualizar(pokemon_id: int, datos: PokemonActualizar, sesion: SesionBD, _: Administrador) -> Pokemon:
    pokemon = _obtener(sesion, pokemon_id, bloquear=True)
    _aplicar(pokemon, datos, _categorias(sesion, datos.tipos))
    sesion.commit()
    return pokemon


@router.patch(
    "/{pokemon_id}/stock",
    response_model=PokemonSalida,
    responses={404: {"model": Error}, 409: {"model": Error}},
    summary="Sumar o restar existencias (administrador)",
)
def ajustar_stock(pokemon_id: int, datos: AjusteStock, sesion: SesionBD, _: Administrador) -> Pokemon:
    pokemon = _obtener(sesion, pokemon_id, bloquear=True)
    if pokemon.stock + datos.delta < 0:
        raise HTTPException(status.HTTP_409_CONFLICT, f"El stock de {pokemon.nombre} no puede quedar negativo.")
    pokemon.stock += datos.delta
    sesion.commit()
    return pokemon


@router.patch(
    "/{pokemon_id}/estado",
    response_model=PokemonSalida,
    responses={404: {"model": Error}},
    summary="Habilitar o deshabilitar en el catálogo (administrador)",
)
def cambiar_estado(pokemon_id: int, datos: CambioEstado, sesion: SesionBD, _: Administrador) -> Pokemon:
    pokemon = _obtener(sesion, pokemon_id)
    pokemon.activo = datos.activo
    sesion.commit()
    return pokemon


@router.delete(
    "/{pokemon_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={404: {"model": Error}, 409: {"model": Error, "description": "Tiene pedidos o inventarios"}},
    summary="Eliminar Pokémon sin historial (administrador)",
)
def eliminar(pokemon_id: int, sesion: SesionBD, _: Administrador) -> Response:
    pokemon = _obtener(sesion, pokemon_id)
    tiene_historial = sesion.scalar(
        select(
            exists().where(DetallePedido.pokemon_id == pokemon_id)
            | exists().where(PokemonAdquirido.pokemon_id == pokemon_id)
        )
    )
    if tiene_historial:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"{pokemon.nombre} aparece en pedidos o inventarios y no puede eliminarse. Deshabilítalo en su lugar.",
        )
    sesion.delete(pokemon)
    sesion.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
