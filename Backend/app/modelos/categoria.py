from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Identity, Index, Integer, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.base_datos import Base


class Categoria(Base):
    __tablename__ = "categories"
    __table_args__ = (
        CheckConstraint("length(btrim(name)) >= 2", name="name"),
        CheckConstraint("color ~ '^#[0-9A-Fa-f]{6}$'", name="color"),
        Index("ux_categories_name", text("lower(name)"), unique=True),
    )

    id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    nombre: Mapped[str] = mapped_column("name", String(40))
    # Color del tipo (fondo de tarjetas e insignias), editable por el administrador.
    color: Mapped[str] = mapped_column(String(7), default="#A8A77A", server_default="#A8A77A")
    creado_en: Mapped[datetime] = mapped_column("created_at", DateTime(timezone=True), server_default=func.now())
