"""Configuración leída de variables de entorno (o de un archivo .env)."""

import logging
import secrets
from functools import lru_cache
from zoneinfo import ZoneInfo

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

registro = logging.getLogger("uvicorn.error")


class Configuracion(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://poketienda:poketienda@localhost:5432/poketienda"
    # Sin valor por defecto en el código: si no se define JWT_SECRET se genera uno
    # aleatorio al arrancar (las sesiones se cierran cuando se reinicia la API).
    jwt_secret: str = ""
    jwt_minutos: int = 480
    cors_origins: str = "http://localhost:4200"
    zona_horaria: str = "America/Bogota"
    creditos_iniciales: int = 1000
    # Carpeta donde se guardan los archivos subidos por el administrador (volumen de Docker).
    carpeta_multimedia: str = "media"
    max_bytes_imagen: int = 3 * 1024 * 1024
    max_bytes_audio: int = 1024 * 1024

    @model_validator(mode="after")
    def secreto_jwt_seguro(self) -> "Configuracion":
        if not self.jwt_secret:
            self.jwt_secret = secrets.token_urlsafe(48)
            registro.warning(
                "JWT_SECRET no está definido: se generó uno aleatorio. "
                "Las sesiones se invalidarán al reiniciar la API. Defínelo en .env para conservarlas."
            )
        elif len(self.jwt_secret.encode()) < 32:
            raise ValueError("JWT_SECRET debe tener al menos 32 caracteres (HS256).")
        return self

    @property
    def lista_cors(self) -> list[str]:
        return [origen.strip() for origen in self.cors_origins.split(",") if origen.strip()]

    @property
    def zona(self) -> ZoneInfo:
        return ZoneInfo(self.zona_horaria)


@lru_cache
def obtener_configuracion() -> Configuracion:
    return Configuracion()


configuracion = obtener_configuracion()
