from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, false, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.base_datos import Base
from app.modelos.pokemon import Pokemon


class PokemonAdquirido(Base):
    """Inventario personal: cuántos ejemplares de cada Pokémon tiene un usuario."""

    __tablename__ = "user_pokemon"

    usuario_id: Mapped[int] = mapped_column("user_id", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    pokemon_id: Mapped[int] = mapped_column("product_id", ForeignKey("products.id"), primary_key=True)
    cantidad: Mapped[int] = mapped_column("quantity", Integer)
    ultima_compra: Mapped[datetime] = mapped_column("last_purchase_at", DateTime(timezone=True), server_default=func.now())
    acompanante: Mapped[bool] = mapped_column("companion", Boolean, server_default=false(), default=False)

    pokemon: Mapped[Pokemon] = relationship(lazy="joined")
