from typing import Annotated, Literal

from pydantic import EmailStr, Field, field_validator

from app.esquemas.comun import NOMBRE_PERSONA, NOMBRE_USUARIO, EsquemaEntrada, EsquemaSalida, Texto


class RegistroEntrada(EsquemaEntrada):
    usuario: Texto(3, 30, NOMBRE_USUARIO)
    contrasena: str = Field(min_length=8, max_length=128)
    nombre: Texto(2, 100, NOMBRE_PERSONA)
    correo: Annotated[EmailStr, Field(max_length=254)]
    edad: int = Field(strict=True, ge=0, le=120)

    @field_validator("contrasena")
    @classmethod
    def no_solo_espacios(cls, valor: str) -> str:
        if not valor.strip():
            raise ValueError("La contraseña no puede contener solo espacios.")
        return valor


class LoginEntrada(EsquemaEntrada):
    usuario: Texto(1, 30)
    contrasena: str = Field(min_length=1, max_length=128)


class UsuarioSalida(EsquemaSalida):
    id: int
    usuario: str
    nombre: str
    edad: int
    correo: str
    rol: Literal["cliente", "admin"]
    creditos: int


class RespuestaSesion(EsquemaSalida):
    token: str
    tipo: str = "bearer"
    usuario: UsuarioSalida


class RecargaEntrada(EsquemaEntrada):
    cantidad: int = Field(strict=True, ge=1, le=100_000)
