from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Identity, Index, Integer, SmallInteger, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.base_datos import Base


class Usuario(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("username ~ '^[A-Za-z0-9_.-]{3,30}$'", name="username"),
        CheckConstraint("length(btrim(full_name)) >= 2", name="full_name"),
        CheckConstraint("age BETWEEN 0 AND 120", name="age"),
        CheckConstraint("role IN ('cliente', 'admin')", name="role"),
        CheckConstraint("credits >= 0", name="credits"),
        # Únicos sin distinguir mayúsculas.
        Index("ux_users_username", text("lower(username)"), unique=True),
        Index("ux_users_email", text("lower(email)"), unique=True),
    )

    id: Mapped[int] = mapped_column(Integer, Identity(always=True), primary_key=True)
    usuario: Mapped[str] = mapped_column("username", String(30))
    contrasena_hash: Mapped[str] = mapped_column("password_hash", String(255))
    nombre: Mapped[str] = mapped_column("full_name", String(100))
    edad: Mapped[int] = mapped_column("age", SmallInteger)
    correo: Mapped[str] = mapped_column("email", String(254))
    rol: Mapped[str] = mapped_column("role", String(10), server_default="cliente")
    creditos: Mapped[int] = mapped_column("credits", Integer, server_default="1000")
    creado_en: Mapped[datetime] = mapped_column("created_at", DateTime(timezone=True), server_default=func.now())
