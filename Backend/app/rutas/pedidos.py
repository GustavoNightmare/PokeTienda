from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select

from app.dependencias import Administrador, SesionBD, UsuarioActual
from app.esquemas.comun import Error
from app.esquemas.pedido import CambioEstadoPedido, EstadoPedido, PedidoCrear, PedidoSalida
from app.modelos import Pedido
from app.servicios.compras import confirmar_compra

router = APIRouter(prefix="/api/pedidos", tags=["Pedidos"])


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=PedidoSalida,
    responses={
        200: {"model": PedidoSalida, "description": "Reintento: la compra ya estaba registrada con esa clave"},
        404: {"model": Error, "description": "Pokémon inexistente"},
        409: {"model": Error, "description": "Sin stock, Pokémon deshabilitado o saldo insuficiente"},
    },
    summary="Confirmar una compra con créditos",
)
def crear(solicitud: PedidoCrear, sesion: SesionBD, usuario: UsuarioActual, response: Response) -> PedidoSalida:
    pedido, creado = confirmar_compra(sesion, usuario.id, solicitud)
    response.status_code = status.HTTP_201_CREATED if creado else status.HTTP_200_OK
    response.headers["Location"] = f"/api/pedidos/{pedido.id}"
    return PedidoSalida.desde_modelo(pedido)


@router.get("/mios", response_model=list[PedidoSalida], summary="Historial de pedidos del usuario autenticado")
def mis_pedidos(sesion: SesionBD, usuario: UsuarioActual) -> list[PedidoSalida]:
    pedidos = sesion.scalars(
        select(Pedido).where(Pedido.usuario_id == usuario.id).order_by(Pedido.creado_en.desc(), Pedido.id.desc())
    )
    return [PedidoSalida.desde_modelo(p) for p in pedidos]


@router.get("", response_model=list[PedidoSalida], summary="Todos los pedidos (administrador)")
def listar(sesion: SesionBD, _: Administrador, estado: EstadoPedido | None = None) -> list[PedidoSalida]:
    consulta = select(Pedido).order_by(Pedido.creado_en.desc(), Pedido.id.desc())
    if estado:
        consulta = consulta.where(Pedido.estado == estado)
    return [PedidoSalida.desde_modelo(p) for p in sesion.scalars(consulta)]


@router.get(
    "/{pedido_id}",
    response_model=PedidoSalida,
    responses={403: {"model": Error}, 404: {"model": Error}},
    summary="Detalle de un pedido (dueño o administrador)",
)
def obtener(pedido_id: int, sesion: SesionBD, usuario: UsuarioActual) -> PedidoSalida:
    pedido = sesion.get(Pedido, pedido_id)
    if pedido is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "El pedido no existe.")
    if pedido.usuario_id != usuario.id and usuario.rol != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No puedes consultar pedidos de otros usuarios.")
    return PedidoSalida.desde_modelo(pedido)


@router.patch(
    "/{pedido_id}/estado",
    response_model=PedidoSalida,
    responses={404: {"model": Error}},
    summary="Cambiar el estado de un pedido (administrador)",
)
def cambiar_estado(pedido_id: int, datos: CambioEstadoPedido, sesion: SesionBD, _: Administrador) -> PedidoSalida:
    pedido = sesion.get(Pedido, pedido_id)
    if pedido is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "El pedido no existe.")
    pedido.estado = datos.estado
    sesion.commit()
    sesion.refresh(pedido)
    return PedidoSalida.desde_modelo(pedido)
