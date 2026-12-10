"""Entorno de Alembic: usa la misma URL y los mismos modelos que la API."""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

import app.modelos  # noqa: F401  (registra todas las tablas en Base.metadata)
from app.base_datos import Base
from app.configuracion import configuracion

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name, disable_existing_loggers=False)

# Metadatos de los modelos ORM: `alembic revision --autogenerate` los compara con la BD.
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Genera el SQL sin conectarse (alembic upgrade head --sql)."""
    context.configure(
        url=configuracion.database_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    motor = create_engine(configuracion.database_url, poolclass=pool.NullPool)
    with motor.connect() as conexion:
        context.configure(connection=conexion, target_metadata=target_metadata, compare_type=True)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
