from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select

from app.configuracion import configuracion
from app.dependencias import SesionBD, UsuarioActual
from app.esquemas.comun import Error
from app.esquemas.usuario import LoginEntrada, RegistroEntrada, RespuestaSesion, UsuarioSalida
from app.modelos import Usuario
from app.seguridad import crear_token, hashear_contrasena, verificar_contrasena

router = APIRouter(prefix="/api/auth", tags=["Autenticación"])


@router.post(
    "/registro",
    status_code=status.HTTP_201_CREATED,
    response_model=RespuestaSesion,
    responses={409: {"model": Error, "description": "Usuario o correo ya registrados"}},
    summary="Crear una cuenta de cliente",
)
def registrar(datos: RegistroEntrada, sesion: SesionBD) -> RespuestaSesion:
    if sesion.scalar(select(Usuario.id).where(func.lower(Usuario.usuario) == datos.usuario.lower())):
        raise HTTPException(status.HTTP_409_CONFLICT, "Ese nombre de usuario ya está registrado.")
    if sesion.scalar(select(Usuario.id).where(func.lower(Usuario.correo) == datos.correo.lower())):
        raise HTTPException(status.HTTP_409_CONFLICT, "Ese correo electrónico ya está en uso.")

    usuario = Usuario(
        usuario=datos.usuario,
        contrasena_hash=hashear_contrasena(datos.contrasena),
        nombre=datos.nombre,
        edad=datos.edad,
        correo=datos.correo,
        rol="cliente",  # Nunca se acepta un rol enviado por el cliente.
        creditos=configuracion.creditos_iniciales,
    )
    sesion.add(usuario)
    sesion.commit()
    return RespuestaSesion(token=crear_token(usuario.id), usuario=UsuarioSalida.model_validate(usuario))


@router.post(
    "/login",
    response_model=RespuestaSesion,
    responses={401: {"model": Error, "description": "Credenciales incorrectas"}},
    summary="Iniciar sesión con usuario y contraseña",
)
def iniciar_sesion(datos: LoginEntrada, sesion: SesionBD) -> RespuestaSesion:
    usuario = sesion.scalar(select(Usuario).where(func.lower(Usuario.usuario) == datos.usuario.lower()))
    if usuario is None or not verificar_contrasena(datos.contrasena, usuario.contrasena_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Usuario o contraseña incorrectos.")
    return RespuestaSesion(token=crear_token(usuario.id), usuario=UsuarioSalida.model_validate(usuario))


@router.get("/perfil", response_model=UsuarioSalida, summary="Perfil y saldo del usuario autenticado")
def perfil(usuario: UsuarioActual) -> Usuario:
    return usuario
