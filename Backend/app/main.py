"""Punto de entrada de la API REST de PokeTienda."""

import logging
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.base_datos import motor
from app.configuracion import configuracion
from app.errores import registrar_manejadores
from app.rutas import (
    autenticacion, categorias, favoritos, inventario, multimedia, pedidos, pokemons, reportes, usuarios,
)

logging.basicConfig(level=logging.INFO)

DESCRIPCION = """
API REST de **PokeTienda**: catálogo de Pokémon, carrito, compras con créditos virtuales,
historial de pedidos e inventario personal.

**Cómo probar endpoints protegidos:** llama a `POST /api/auth/login` (por ejemplo `ash` / `pikachu123`
o `admin` / `admin123`), copia el `token` y pégalo en el botón **Authorize**.
"""

app = FastAPI(
    title="PokeTienda API",
    description=DESCRIPCION,
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=configuracion.lista_cors,
    allow_methods=["*"],
    allow_headers=["*"],
)

registrar_manejadores(app)

for modulo in (autenticacion, pokemons, categorias, pedidos, inventario, favoritos, usuarios, multimedia, reportes):
    app.include_router(modulo.router)

# Archivos subidos por el administrador (sprites, gritos, imágenes).
Path(configuracion.carpeta_multimedia).mkdir(parents=True, exist_ok=True)
app.mount("/api/media", StaticFiles(directory=configuracion.carpeta_multimedia), name="media")


@app.get("/api/salud", tags=["Salud"], summary="Comprueba la API y la conexión a PostgreSQL")
def salud() -> dict[str, str]:
    with motor.connect() as conexion:
        conexion.execute(text("SELECT 1"))
    return {"estado": "ok", "baseDatos": "ok"}
