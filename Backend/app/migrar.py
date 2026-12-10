"""Aplica las migraciones de Alembic antes de arrancar la API.

Uso:  python -m app.migrar      (el contenedor del backend lo ejecuta en cada arranque)

- Base vacía: crea las tablas (0001) y carga los datos iniciales (0002).
- Base ya migrada: aplica solo las migraciones nuevas (si no hay, no hace nada).
- Base creada antes de usar Alembic (con los antiguos scripts SQL): ya tiene tablas y
  datos, así que se marca como migración 0002 (`alembic stamp`) sin tocar nada y luego
  se aplican las migraciones posteriores.
"""

import logging
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect

from app.base_datos import motor

registro = logging.getLogger("migrar")
registro.setLevel(logging.INFO)  # alembic.ini deja la raíz en WARNING
REVISION_BASE_EXISTENTE = "0002"


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s [%(name)s] %(message)s")
    config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))

    tablas = set(inspect(motor).get_table_names())
    if "users" in tablas and "alembic_version" not in tablas:
        registro.info("Base creada antes de Alembic: se marca como revisión %s.", REVISION_BASE_EXISTENTE)
        command.stamp(config, REVISION_BASE_EXISTENTE)

    command.upgrade(config, "head")
    registro.info("Base de datos al día.")


if __name__ == "__main__":
    main()
