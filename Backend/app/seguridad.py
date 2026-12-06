"""Hash de contraseñas (bcrypt) y tokens de sesión (JWT)."""

from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.configuracion import configuracion

ALGORITMO = "HS256"


def _bytes(contrasena: str) -> bytes:
    # bcrypt solo usa los primeros 72 bytes; se recorta igual al crear y al verificar.
    return contrasena.encode("utf-8")[:72]


def hashear_contrasena(contrasena: str) -> str:
    return bcrypt.hashpw(_bytes(contrasena), bcrypt.gensalt()).decode("utf-8")


def verificar_contrasena(contrasena: str, hash_guardado: str) -> bool:
    try:
        return bcrypt.checkpw(_bytes(contrasena), hash_guardado.encode("utf-8"))
    except ValueError:
        return False


def crear_token(usuario_id: int) -> str:
    ahora = datetime.now(UTC)
    datos = {"sub": str(usuario_id), "iat": ahora, "exp": ahora + timedelta(minutes=configuracion.jwt_minutos)}
    return jwt.encode(datos, configuracion.jwt_secret, algorithm=ALGORITMO)


def leer_token(token: str) -> int | None:
    """Devuelve el id del usuario o None si el token es inválido o expiró."""
    try:
        datos = jwt.decode(token, configuracion.jwt_secret, algorithms=[ALGORITMO])
        return int(datos["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
