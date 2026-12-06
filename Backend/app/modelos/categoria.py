from datetime import datetime

from sqlalchemy import DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.base_datos import Base


class Categoria(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nombre: Mapped[str] = mapped_column("name", String(40))
    color: Mapped[str] = mapped_column(String(7), default="#A8A77A")
    creado_en: Mapped[datetime] = mapped_column("created_at", DateTime(timezone=True), server_default=func.now())
