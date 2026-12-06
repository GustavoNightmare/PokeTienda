from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field, field_validator

from app.configuracion import configuracion
from app.esquemas.comun import NOMBRE_PERSONA, EsquemaEntrada, EsquemaSalida, Texto
from app.modelos import Pedido

EstadoPedido = Literal["Confirmado", "En preparación", "Entregado"]


class ItemPedidoEntrada(EsquemaEntrada):
    pokemon_id: int = Field(strict=True, ge=1, le=9999)
    cantidad: int = Field(strict=True, ge=1, le=99)


class DatosEntrega(EsquemaEntrada):
    nombre_destinatario: Texto(3, 100, NOMBRE_PERSONA)
    telefono: Texto(7, 15, r"^[0-9]{7,15}$")
    ciudad: Texto(2, 80)
    direccion: Texto(5, 150)
    notas: Texto(0, 200) | None = None

    @field_validator("notas")
    @classmethod
    def vacio_a_nulo(cls, notas: str | None) -> str | None:
        return notas or None


class PedidoCrear(EsquemaEntrada):
    """El navegador solo envía qué quiere y cuánto: precios y total se calculan en el servidor."""

    items: list[ItemPedidoEntrada] = Field(min_length=1, max_length=50)
    datos_entrega: DatosEntrega
    clave_idempotencia: UUID = Field(description="UUID generado por el cliente para no procesar dos veces la misma compra")

    @field_validator("items")
    @classmethod
    def sin_duplicados(cls, items: list[ItemPedidoEntrada]) -> list[ItemPedidoEntrada]:
        if len({i.pokemon_id for i in items}) != len(items):
            raise ValueError("Cada Pokémon debe aparecer una sola vez en el pedido.")
        return items


class DatosEntregaSalida(EsquemaSalida):
    nombre_destinatario: str
    telefono: str
    ciudad: str
    direccion: str
    notas: str | None = None


class DetalleSalida(EsquemaSalida):
    pokemon_id: int
    nombre: str
    imagen: str
    precio_unitario: int
    cantidad: int
    subtotal: int


class PedidoSalida(EsquemaSalida):
    id: int
    codigo: str
    usuario_id: int
    nombre_cliente: str
    usuario_cliente: str
    fecha: str = Field(description="AAAA-MM-DD en la zona horaria de la tienda")
    fecha_hora: datetime
    estado: EstadoPedido
    datos_entrega: DatosEntregaSalida
    detalles: list[DetalleSalida]
    total: int

    @classmethod
    def desde_modelo(cls, pedido: Pedido) -> "PedidoSalida":
        local = pedido.creado_en.astimezone(configuracion.zona)
        return cls(
            id=pedido.id,
            codigo=pedido.codigo,
            usuario_id=pedido.usuario_id,
            nombre_cliente=pedido.usuario.nombre,
            usuario_cliente=pedido.usuario.usuario,
            fecha=local.date().isoformat(),
            fecha_hora=local,
            estado=pedido.estado,
            datos_entrega=DatosEntregaSalida(
                nombre_destinatario=pedido.nombre_destinatario,
                telefono=pedido.telefono,
                ciudad=pedido.ciudad,
                direccion=pedido.direccion,
                notas=pedido.notas,
            ),
            detalles=[
                DetalleSalida(
                    pokemon_id=d.pokemon_id,
                    nombre=d.nombre,
                    imagen=d.imagen,
                    precio_unitario=d.precio_unitario,
                    cantidad=d.cantidad,
                    subtotal=d.precio_unitario * d.cantidad,
                )
                for d in pedido.detalles
            ],
            total=pedido.total,
        )


class CambioEstadoPedido(EsquemaEntrada):
    estado: EstadoPedido
