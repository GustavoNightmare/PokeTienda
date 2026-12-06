from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import func, select

from app.dependencias import Administrador, SesionBD
from app.esquemas.categoria import COLOR_POR_DEFECTO, CategoriaEntrada, CategoriaSalida
from app.esquemas.comun import Error
from app.modelos import Categoria, Pokemon, PokemonCategoria

router = APIRouter(prefix="/api/categorias", tags=["Categorías"])


def _contar(sesion: SesionBD, categoria_id: int, solo_activos: bool = True) -> int:
    consulta = select(func.count()).select_from(PokemonCategoria).where(PokemonCategoria.categoria_id == categoria_id)
    if solo_activos:
        consulta = consulta.join(Pokemon, Pokemon.id == PokemonCategoria.pokemon_id).where(Pokemon.activo.is_(True))
    return sesion.scalar(consulta) or 0


def _salida(sesion: SesionBD, categoria: Categoria) -> CategoriaSalida:
    return CategoriaSalida(
        id=categoria.id, nombre=categoria.nombre, color=categoria.color, cantidad_pokemons=_contar(sesion, categoria.id)
    )


def _obtener(sesion: SesionBD, categoria_id: int) -> Categoria:
    categoria = sesion.get(Categoria, categoria_id)
    if categoria is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "La categoría no existe.")
    return categoria


def _validar_nombre_libre(sesion: SesionBD, nombre: str, excepto_id: int | None = None) -> None:
    consulta = select(Categoria.id).where(func.lower(Categoria.nombre) == nombre.lower())
    if excepto_id is not None:
        consulta = consulta.where(Categoria.id != excepto_id)
    if sesion.scalar(consulta):
        raise HTTPException(status.HTTP_409_CONFLICT, f"Ya existe la categoría {nombre}.")


@router.get("", response_model=list[CategoriaSalida], summary="Listar categorías (tipos Pokémon)")
def listar(sesion: SesionBD) -> list[CategoriaSalida]:
    conteo = (
        select(PokemonCategoria.categoria_id.label("categoria_id"), func.count().label("total"))
        .join(Pokemon, Pokemon.id == PokemonCategoria.pokemon_id)
        .where(Pokemon.activo.is_(True))
        .group_by(PokemonCategoria.categoria_id)
        .subquery()
    )
    filas = sesion.execute(
        select(Categoria, func.coalesce(conteo.c.total, 0))
        .outerjoin(conteo, conteo.c.categoria_id == Categoria.id)
        .order_by(Categoria.id)
    ).all()
    return [CategoriaSalida(id=c.id, nombre=c.nombre, color=c.color, cantidad_pokemons=total) for c, total in filas]


@router.get("/{categoria_id}", response_model=CategoriaSalida, responses={404: {"model": Error}})
def obtener(categoria_id: int, sesion: SesionBD) -> CategoriaSalida:
    return _salida(sesion, _obtener(sesion, categoria_id))


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=CategoriaSalida,
    responses={409: {"model": Error}},
    summary="Crear categoría (administrador)",
)
def crear(datos: CategoriaEntrada, sesion: SesionBD, _: Administrador, response: Response) -> CategoriaSalida:
    _validar_nombre_libre(sesion, datos.nombre)
    categoria = Categoria(nombre=datos.nombre, color=datos.color or COLOR_POR_DEFECTO)
    sesion.add(categoria)
    sesion.commit()
    response.headers["Location"] = f"/api/categorias/{categoria.id}"
    return _salida(sesion, categoria)


@router.put(
    "/{categoria_id}",
    response_model=CategoriaSalida,
    responses={404: {"model": Error}, 409: {"model": Error}},
    summary="Renombrar o cambiar el color de una categoría (administrador)",
)
def actualizar(categoria_id: int, datos: CategoriaEntrada, sesion: SesionBD, _: Administrador) -> CategoriaSalida:
    categoria = _obtener(sesion, categoria_id)
    _validar_nombre_libre(sesion, datos.nombre, excepto_id=categoria_id)
    categoria.nombre = datos.nombre
    if datos.color:
        categoria.color = datos.color
    sesion.commit()
    return _salida(sesion, categoria)


@router.delete(
    "/{categoria_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={404: {"model": Error}, 409: {"model": Error, "description": "La categoría está en uso"}},
    summary="Eliminar categoría sin Pokémon asociados (administrador)",
)
def eliminar(categoria_id: int, sesion: SesionBD, _: Administrador) -> Response:
    categoria = _obtener(sesion, categoria_id)
    en_uso = _contar(sesion, categoria_id, solo_activos=False)
    if en_uso:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"No se puede eliminar {categoria.nombre}: {en_uso} Pokémon la usan. Cámbiales el tipo primero.",
        )
    sesion.delete(categoria)
    sesion.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
