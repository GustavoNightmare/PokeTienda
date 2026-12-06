"""Dependencias de autenticación y autorización por perfil."""

from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.base_datos import obtener_sesion
from app.modelos import Usuario
from app.seguridad import leer_token

_bearer = HTTPBearer(auto_error=False, description="Pega aquí el token devuelto por /api/auth/login")

SesionBD = Annotated[Session, Depends(obtener_sesion)]


def _no_autenticado(mensaje: str) -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, mensaje, headers={"WWW-Authenticate": "Bearer"})


def usuario_opcional(
    sesion: SesionBD,
    credenciales: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> Usuario | None:
    if credenciales is None:
        return None
    usuario_id = leer_token(credenciales.credentials)
    if usuario_id is None:
        raise _no_autenticado("Tu sesión no es válida o expiró. Inicia sesión de nuevo.")
    usuario = sesion.get(Usuario, usuario_id)
    if usuario is None:
        raise _no_autenticado("La cuenta de esta sesión ya no existe.")
    return usuario


def usuario_actual(usuario: Annotated[Usuario | None, Depends(usuario_opcional)]) -> Usuario:
    if usuario is None:
        raise _no_autenticado("Debes iniciar sesión para realizar esta acción.")
    return usuario


def solo_admin(usuario: Annotated[Usuario, Depends(usuario_actual)]) -> Usuario:
    # El rol se lee de la base de datos, nunca del navegador ni del token.
    if usuario.rol != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No tienes permisos de administrador para esta acción.")
    return usuario


UsuarioOpcional = Annotated[Usuario | None, Depends(usuario_opcional)]
UsuarioActual = Annotated[Usuario, Depends(usuario_actual)]
Administrador = Annotated[Usuario, Depends(solo_admin)]
