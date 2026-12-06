from datetime import datetime
from uuid import UUID

from sqlalchemy import Computed, DateTime, ForeignKey, Integer, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.base_datos import Base
from app.modelos.usuario import Usuario


class DetallePedido(Base):
    """Línea del pedido con el nombre, la imagen y el precio unitario vigentes al comprar."""

    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    pedido_id: Mapped[int] = mapped_column("order_id", ForeignKey("orders.id", ondelete="CASCADE"))
    pokemon_id: Mapped[int] = mapped_column("product_id", ForeignKey("products.id"))
    nombre: Mapped[str] = mapped_column("product_name", String(60))
    imagen: Mapped[str] = mapped_column("product_image", String(500))
    precio_unitario: Mapped[int] = mapped_column("unit_price", Integer)
    cantidad: Mapped[int] = mapped_column("quantity", Integer)
    subtotal: Mapped[int] = mapped_column(Integer, Computed("unit_price * quantity", persisted=True))


class Pedido(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    usuario_id: Mapped[int] = mapped_column("user_id", ForeignKey("users.id"))
    estado: Mapped[str] = mapped_column("status", String(20), default="Confirmado")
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
