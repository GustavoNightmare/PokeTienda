"""Reporte de ventas para el administrador (todo se calcula en PostgreSQL con los pedidos guardados)."""

from datetime import datetime, time, timedelta
from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import Date, cast, distinct, func, select

from app.configuracion import configuracion
from app.dependencias import Administrador, SesionBD
from app.esquemas.reporte import (
    PedidosEstado, PokemonVendido, ReporteVentas, ResumenVentas, StockBajo, VentaDia, VentaTipo,
)
from app.modelos import Categoria, DetallePedido, Pedido, Pokemon, PokemonCategoria

router = APIRouter(prefix="/api/reportes", tags=["Reportes (administrador)"])


@router.get("/ventas", response_model=ReporteVentas, summary="Reporte de ventas de los últimos N días (administrador)")
def ventas(
    sesion: SesionBD,
    _: Administrador,
    dias: Annotated[int, Query(ge=1, le=365, description="Cantidad de días hacia atrás, incluido hoy")] = 30,
) -> ReporteVentas:
    zona = configuracion.zona
    hasta = datetime.now(zona).date()
    desde = hasta - timedelta(days=dias - 1)
    inicio = datetime.combine(desde, time.min, tzinfo=zona)
    inicio_anterior = inicio - timedelta(days=dias)
    en_periodo = Pedido.creado_en >= inicio
    dia_local = cast(func.timezone(configuracion.zona_horaria, Pedido.creado_en), Date)

    ingresos, pedidos, clientes = sesion.execute(
        select(func.coalesce(func.sum(Pedido.total), 0), func.count(), func.count(distinct(Pedido.usuario_id))).where(en_periodo)
    ).one()
    unidades = sesion.scalar(
        select(func.coalesce(func.sum(DetallePedido.cantidad), 0)).join(Pedido, Pedido.id == DetallePedido.pedido_id).where(en_periodo)
    )
    anterior = sesion.scalar(
        select(func.coalesce(func.sum(Pedido.total), 0)).where(Pedido.creado_en >= inicio_anterior, Pedido.creado_en < inicio)
    )

    # Ventas por día (los días sin ventas aparecen en 0 para que la gráfica sea continua).
    filas_dia = {
        fila.dia: fila
        for fila in sesion.execute(
            select(dia_local.label("dia"), func.sum(Pedido.total).label("ingresos"), func.count().label("pedidos"))
            .where(en_periodo).group_by(dia_local)
        )
    }
    unidades_dia = dict(sesion.execute(
        select(dia_local, func.sum(DetallePedido.cantidad))
        .join(Pedido, Pedido.id == DetallePedido.pedido_id).where(en_periodo).group_by(dia_local)
    ).all())
    por_dia = []
    for i in range(dias):
        fecha = desde + timedelta(days=i)
        fila = filas_dia.get(fecha)
        por_dia.append(VentaDia(
            fecha=fecha, ingresos=int(fila.ingresos) if fila else 0, pedidos=fila.pedidos if fila else 0,
            unidades=int(unidades_dia.get(fecha, 0)),
        ))

    top = sesion.execute(
        select(
            DetallePedido.pokemon_id, Pokemon.nombre, Pokemon.imagen, Pokemon.sprite_frente,
            func.sum(DetallePedido.cantidad).label("unidades"), func.sum(DetallePedido.subtotal).label("ingresos"),
        )
        .join(Pedido, Pedido.id == DetallePedido.pedido_id)
        .join(Pokemon, Pokemon.id == DetallePedido.pokemon_id)
        .where(en_periodo)
        .group_by(DetallePedido.pokemon_id, Pokemon.nombre, Pokemon.imagen, Pokemon.sprite_frente)
        .order_by(func.sum(DetallePedido.cantidad).desc(), func.sum(DetallePedido.subtotal).desc())
        .limit(5)
    ).all()

    # Por tipo principal (position = 1) para no contar dos veces a los Pokémon de dos tipos.
    por_tipo = sesion.execute(
        select(Categoria.nombre, Categoria.color, func.sum(DetallePedido.cantidad), func.sum(DetallePedido.subtotal))
        .join(Pedido, Pedido.id == DetallePedido.pedido_id)
        .join(PokemonCategoria, (PokemonCategoria.pokemon_id == DetallePedido.pokemon_id) & (PokemonCategoria.posicion == 1))
        .join(Categoria, Categoria.id == PokemonCategoria.categoria_id)
        .where(en_periodo)
        .group_by(Categoria.nombre, Categoria.color)
        .order_by(func.sum(DetallePedido.subtotal).desc())
    ).all()

    por_estado = sesion.execute(
        select(Pedido.estado, func.count()).where(en_periodo).group_by(Pedido.estado).order_by(Pedido.estado)
    ).all()

    stock_bajo = sesion.execute(
        select(Pokemon.id, Pokemon.nombre, Pokemon.stock)
        .where(Pokemon.activo.is_(True), Pokemon.stock <= 2)
        .order_by(Pokemon.stock, Pokemon.id).limit(8)
    ).all()

    return ReporteVentas(
        desde=desde, hasta=hasta, dias=dias,
        resumen=ResumenVentas(
            ingresos=int(ingresos), pedidos=pedidos, unidades=int(unidades), clientes=clientes,
            ticket_promedio=int(ingresos) // pedidos if pedidos else 0,
            ingresos_periodo_anterior=int(anterior),
            variacion_ingresos=round((int(ingresos) - int(anterior)) * 100 / int(anterior), 1) if anterior else None,
        ),
        por_dia=por_dia,
        top_pokemons=[
            PokemonVendido(pokemon_id=t.pokemon_id, nombre=t.nombre, imagen=t.imagen, sprite_frente=t.sprite_frente,
                           unidades=int(t.unidades), ingresos=int(t.ingresos))
            for t in top
        ],
        por_tipo=[VentaTipo(tipo=n, color=c, unidades=int(u), ingresos=int(i)) for n, c, u, i in por_tipo],
        por_estado=[PedidosEstado(estado=e, pedidos=n) for e, n in por_estado],
        stock_bajo=[StockBajo(pokemon_id=i, nombre=n, stock=s) for i, n, s in stock_bajo],
    )
