from datetime import datetime

from sqlalchemy import (
    Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, SmallInteger, String, UniqueConstraint, func, text,
    true,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.base_datos import Base
from app.modelos.categoria import Categoria


class PokemonCategoria(Base):
    """Asociación N:M entre Pokémon y categorías, con la posición del tipo (1 = principal)."""

    __tablename__ = "product_categories"
    __table_args__ = (
        CheckConstraint("position BETWEEN 1 AND 2", name="position"),
        UniqueConstraint("product_id", "position"),
        Index("ix_product_categories_category", "category_id"),
    )

    pokemon_id: Mapped[int] = mapped_column(
        "product_id", ForeignKey("products.id", ondelete="CASCADE"), primary_key=True
    )
    categoria_id: Mapped[int] = mapped_column(
        "category_id", ForeignKey("categories.id", ondelete="RESTRICT"), primary_key=True
    )
    posicion: Mapped[int] = mapped_column("position", SmallInteger, default=1, server_default="1")

    categoria: Mapped[Categoria] = relationship(lazy="joined")


class Pokemon(Base):
    """Producto del catálogo. El id es el número de Pokédex."""

    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint("id BETWEEN 1 AND 9999", name="id"),
        CheckConstraint("length(btrim(name)) >= 2", name="name"),
        CheckConstraint("price > 0", name="price"),
        CheckConstraint("stock >= 0", name="stock"),
        Index("ix_products_active_price", "active", "price"),
        Index("ix_products_name_lower", text("lower(name)")),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    nombre: Mapped[str] = mapped_column("name", String(60))
    precio: Mapped[int] = mapped_column("price", Integer)
    stock: Mapped[int] = mapped_column(Integer, server_default="0")
    ilustracion: Mapped[str] = mapped_column("illustration", String(40), default="generica", server_default="generica")
    imagen: Mapped[str] = mapped_column("image", String(500))
    descripcion: Mapped[str] = mapped_column("description", String(240))
    # Multimedia opcional: sprites animados (GIF) y grito. Rutas locales o subidas en /api/media/.
    sprite_frente: Mapped[str | None] = mapped_column("sprite_front", String(500))
    sprite_espalda: Mapped[str | None] = mapped_column("sprite_back", String(500))
    sprite_shiny: Mapped[str | None] = mapped_column("sprite_shiny", String(500))
    grito: Mapped[str | None] = mapped_column("cry", String(500))
    activo: Mapped[bool] = mapped_column("active", Boolean, default=True, server_default=true())
    creado_en: Mapped[datetime] = mapped_column("created_at", DateTime(timezone=True), server_default=func.now())
    actualizado_en: Mapped[datetime] = mapped_column(
        "updated_at", DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    asociaciones: Mapped[list[PokemonCategoria]] = relationship(
        order_by=PokemonCategoria.posicion, cascade="all, delete-orphan", lazy="selectin"
    )

    @property
    def tipos(self) -> list[str]:
        return [asociacion.categoria.nombre for asociacion in self.asociaciones]

    @property
    def colores(self) -> list[str]:
        """Color de cada tipo, en el mismo orden que `tipos`."""
        return [asociacion.categoria.color for asociacion in self.asociaciones]

    def asignar_categorias(self, categorias: list[Categoria]) -> None:
        self.asociaciones = [
            PokemonCategoria(categoria_id=c.id, categoria=c, posicion=i) for i, c in enumerate(categorias, start=1)
        ]
