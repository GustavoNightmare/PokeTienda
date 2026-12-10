from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.base_datos import Base
from app.modelos.pokemon import Pokemon


class Favorito(Base):
    """Pokémon marcado con corazón por un usuario."""

    __tablename__ = "favorites"
    __table_args__ = (Index("ix_favorites_product", "product_id"),)

    usuario_id: Mapped[int] = mapped_column("user_id", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    pokemon_id: Mapped[int] = mapped_column("product_id", ForeignKey("products.id", ondelete="CASCADE"), primary_key=True)
    creado_en: Mapped[datetime] = mapped_column("created_at", DateTime(timezone=True), server_default=func.now())

    pokemon: Mapped[Pokemon] = relationship(lazy="joined")
