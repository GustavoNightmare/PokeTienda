"""Conexión a PostgreSQL con SQLAlchemy 2."""

from collections.abc import Iterator

from sqlalchemy import MetaData, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.configuracion import configuracion

motor = create_engine(configuracion.database_url, pool_pre_ping=True)
SesionLocal = sessionmaker(bind=motor, autoflush=False, expire_on_commit=False)

# Nombres de restricciones iguales a los que PostgreSQL pone por defecto
# (users_pkey, orders_user_id_fkey, users_age_check...). Así Alembic genera
# migraciones con nombres estables y fáciles de reconocer.
CONVENCION_NOMBRES = {
    "pk": "%(table_name)s_pkey",
    "fk": "%(table_name)s_%(column_0_name)s_fkey",
    "uq": "%(table_name)s_%(column_0_N_name)s_key",
    "ck": "%(table_name)s_%(constraint_name)s_check",
    "ix": "ix_%(table_name)s_%(column_0_N_name)s",
}


class Base(DeclarativeBase):
    """Base de todos los modelos ORM. Su `metadata` es la que usa Alembic (alembic/env.py)."""

    metadata = MetaData(naming_convention=CONVENCION_NOMBRES)


def obtener_sesion() -> Iterator[Session]:
    """Dependencia de FastAPI: una sesión por petición, siempre cerrada al final."""
    with SesionLocal() as sesion:
        yield sesion
