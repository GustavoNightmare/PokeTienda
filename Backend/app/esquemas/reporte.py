from datetime import date

from app.esquemas.comun import EsquemaSalida


class ResumenVentas(EsquemaSalida):
    ingresos: int
    pedidos: int
    unidades: int
    clientes: int
    ticket_promedio: int
    ingresos_periodo_anterior: int
    variacion_ingresos: float | None  # % frente al periodo anterior de igual duración


class VentaDia(EsquemaSalida):
    fecha: date
    ingresos: int
    pedidos: int
    unidades: int


class PokemonVendido(EsquemaSalida):
    pokemon_id: int
    nombre: str
    imagen: str
    sprite_frente: str | None
    unidades: int
    ingresos: int


class VentaTipo(EsquemaSalida):
    tipo: str
    color: str
    unidades: int
    ingresos: int


class PedidosEstado(EsquemaSalida):
    estado: str
    pedidos: int


class StockBajo(EsquemaSalida):
    pokemon_id: int
    nombre: str
    stock: int


class ReporteVentas(EsquemaSalida):
    desde: date
    hasta: date
    dias: int
    resumen: ResumenVentas
    por_dia: list[VentaDia]
    top_pokemons: list[PokemonVendido]
    por_tipo: list[VentaTipo]
    por_estado: list[PedidosEstado]
    stock_bajo: list[StockBajo]
