from datetime import datetime

from sqlalchemy import DateTime, Integer, SmallInteger, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.base_datos import Base


class Usuario(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    usuario: Mapped[str] = mapped_column("username", String(30))
    contrasena_hash: Mapped[str] = mapped_column("password_hash", String(255))
    nombre: Mapped[str] = mapped_column("full_name", String(100))
    edad: Mapped[int] = mapped_column("age", SmallInteger)
    correo: Mapped[str] = mapped_column("email", String(254))
    rol: Mapped[str] = mapped_column("role", String(10), server_default="cliente")
    creditos: Mapped[int] = mapped_column("credits", Integer)
    creado_en: Mapped[datetime] = mapped_column("created_at", DateTime(timezone=True), server_default=func.now())
