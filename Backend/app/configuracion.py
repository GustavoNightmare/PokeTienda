"""Configuración leída de variables de entorno (o de un archivo .env)."""

from functools import lru_cache
from zoneinfo import ZoneInfo

from pydantic_settings import BaseSettings, SettingsConfigDict


class Configuracion(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://poketienda:poketienda@localhost:5432/poketienda"
    jwt_secret: str = "solo-para-desarrollo-cambiar"
    jwt_minutos: int = 480
    cors_origins: str = "http://localhost:4200"
    zona_horaria: str = "America/Bogota"
    creditos_iniciales: int = 1000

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
