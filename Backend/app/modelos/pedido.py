from datetime import datetime
from uuid import UUID

from sqlalchemy import (
    CheckConstraint, Computed, DateTime, ForeignKey, Identity, Index, Integer, String, UniqueConstraint, Uuid, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.base_datos import Base
from app.modelos.usuario import Usuario


class DetallePedido(Base):
    """Línea del pedido con el nombre, la imagen y el precio unitario vigentes al comprar."""

    __tablename__ = "order_items"
    __table_args__ = (
        CheckConstraint("unit_price > 0", name="unit_price"),
        CheckConstraint("quantity > 0", name="quantity"),
        UniqueConstraint("order_id", "product_id", name="ux_order_items_order_product"),
        Index("ix_order_items_product", "product_id"),
    )

    id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    pedido_id: Mapped[int] = mapped_column("order_id", ForeignKey("orders.id", ondelete="CASCADE"))
    pokemon_id: Mapped[int] = mapped_column("product_id", ForeignKey("products.id", ondelete="RESTRICT"))
    nombre: Mapped[str] = mapped_column("product_name", String(60))
    imagen: Mapped[str] = mapped_column("product_image", String(500))
    precio_unitario: Mapped[int] = mapped_column("unit_price", Integer)
    cantidad: Mapped[int] = mapped_column("quantity", Integer)
    subtotal: Mapped[int] = mapped_column(Integer, Computed("unit_price * quantity", persisted=True))


class Pedido(Base):
    __tablename__ = "orders"
    __table_args__ = (
        CheckConstraint("status IN ('Confirmado', 'En preparación', 'Entregado')", name="status"),
        CheckConstraint("total >= 0", name="total"),
        CheckConstraint("phone ~ '^[0-9]{7,15}$'", name="phone"),
        # Evita procesar dos veces la misma confirmación de compra.
        UniqueConstraint("user_id", "idempotency_key", name="ux_orders_user_idempotency"),
    )

    # Los pedidos empiezan en 1001 (PED-1001, PED-1002...).
    id: Mapped[int] = mapped_column(Integer, Identity(always=True, start=1001), primary_key=True)
    usuario_id: Mapped[int] = mapped_column("user_id", ForeignKey("users.id", ondelete="RESTRICT"))
    estado: Mapped[str] = mapped_column("status", String(20), default="Confirmado", server_default="Confirmado")
    total: Mapped[int] = mapped_column(Integer)
    nombre_destinatario: Mapped[str] = mapped_column("recipient_name", String(100))
    telefono: Mapped[str] = mapped_column("phone", String(15))
    ciudad: Mapped[str] = mapped_column("city", String(80))
    direccion: Mapped[str] = mapped_column("address", String(150))
    notas: Mapped[str | None] = mapped_column("notes", String(200))
    clave_idempotencia: Mapped[UUID] = mapped_column("idempotency_key", Uuid)
    creado_en: Mapped[datetime] = mapped_column("created_at", DateTime(timezone=True), server_default=func.now())
    actualizado_en: Mapped[datetime] = mapped_column(
        "updated_at", DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    usuario: Mapped[Usuario] = relationship(lazy="joined")
    detalles: Mapped[list[DetallePedido]] = relationship(
        order_by=DetallePedido.id, cascade="all, delete-orphan", lazy="selectin"
    )

    @property
    def codigo(self) -> str:
        return f"PED-{self.id}"


# Índices para el historial por usuario y para el reporte de ventas.
Index("ix_orders_user_created", Pedido.usuario_id, Pedido.creado_en.desc())
Index("ix_orders_created", Pedido.creado_en.desc())
