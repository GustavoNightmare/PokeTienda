from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, SmallInteger, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.base_datos import Base
from app.modelos.categoria import Categoria


class PokemonCategoria(Base):
    """Asociación N:M entre Pokémon y categorías, con la posición del tipo (1 = principal)."""

    __tablename__ = "product_categories"

    pokemon_id: Mapped[int] = mapped_column("product_id", ForeignKey("products.id", ondelete="CASCADE"), primary_key=True)
    categoria_id: Mapped[int] = mapped_column("category_id", ForeignKey("categories.id"), primary_key=True)
    posicion: Mapped[int] = mapped_column("position", SmallInteger, default=1)

    categoria: Mapped[Categoria] = relationship(lazy="joined")


class Pokemon(Base):
    """Producto del catálogo. El id es el número de Pokédex."""

    __tablename__ = "products"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    nombre: Mapped[str] = mapped_column("name", String(60))
    precio: Mapped[int] = mapped_column("price", Integer)
    stock: Mapped[int] = mapped_column(Integer)
    ilustracion: Mapped[str] = mapped_column("illustration", String(40), default="generica")
    imagen: Mapped[str] = mapped_column("image", String(500))
    descripcion: Mapped[str] = mapped_column("description", String(240))
    activo: Mapped[bool] = mapped_column("active", Boolean, default=True)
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

    def asignar_categorias(self, categorias: list[Categoria]) -> None:
        self.asociaciones = [
            PokemonCategoria(categoria_id=c.id, categoria=c, posicion=i) for i, c in enumerate(categorias, start=1)
        ]
