"""Datos iniciales: 102 Pokémon, tipos con color, cuentas de prueba, pedidos y ventas de demostración.

Ejecuta los scripts SQL de Backend/db/:
  - 02_semilla.sql      (generado por scripts/generar_semilla.py desde PokéAPI)
  - 03_ventas_demo.sql  (ventas de los últimos 30 días para el reporte)

Revisión: 0002
Anterior: 0001
Fecha: 2026-12-10
"""
from collections.abc import Sequence
from pathlib import Path

from alembic import op

revision: str = "0002"
down_revision: str | Sequence[str] | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

CARPETA_SQL = Path(__file__).resolve().parents[2] / "db"
SCRIPTS = ("02_semilla.sql", "03_ventas_demo.sql")


def _leer(nombre: str) -> str:
    """Lee un script quitando BEGIN/COMMIT: Alembic ya ejecuta cada migración en una transacción."""
    lineas = (CARPETA_SQL / nombre).read_text(encoding="utf-8").splitlines()
    return "\n".join(l for l in lineas if l.strip().upper() not in ("BEGIN;", "COMMIT;"))


def upgrade() -> None:
    # Se usa el cursor del driver (psycopg) para enviar cada archivo tal cual, sin que
    # SQLAlchemy interprete los ":" o "%" del texto como parámetros.
    cursor = op.get_bind().connection.dbapi_connection.cursor()
    for nombre in SCRIPTS:
        cursor.execute(_leer(nombre))


def downgrade() -> None:
    # Vacía las tablas y reinicia los contadores (los pedidos vuelven a empezar en 1001).
    op.execute(
        "TRUNCATE favorites, user_pokemon, order_items, orders, product_categories, "
        "products, categories, users RESTART IDENTITY"
    )
