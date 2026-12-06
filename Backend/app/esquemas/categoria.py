from app.esquemas.comun import NOMBRE_PERSONA, EsquemaEntrada, EsquemaSalida, Texto


class CategoriaEntrada(EsquemaEntrada):
    nombre: Texto(2, 40, NOMBRE_PERSONA)


class CategoriaSalida(EsquemaSalida):
    id: int
    nombre: str
    cantidad_pokemons: int = 0
