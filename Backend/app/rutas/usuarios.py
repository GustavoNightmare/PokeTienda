from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.dependencias import Administrador, SesionBD
from app.esquemas.comun import Error
from app.esquemas.usuario import RecargaEntrada, UsuarioSalida
from app.modelos import Usuario

router = APIRouter(prefix="/api/usuarios", tags=["Usuarios (administrador)"])


@router.get("", response_model=list[UsuarioSalida], summary="Listar usuarios (administrador)")
def listar(sesion: SesionBD, _: Administrador) -> list[Usuario]:
    return list(sesion.scalars(select(Usuario).order_by(Usuario.id)))


@router.post(
    "/{usuario_id}/creditos",
    response_model=UsuarioSalida,
    responses={404: {"model": Error}},
    summary="Abonar créditos a un usuario (administrador)",
)
def abonar_creditos(usuario_id: int, datos: RecargaEntrada, sesion: SesionBD, _: Administrador) -> Usuario:
    usuario = sesion.scalar(
        select(Usuario).where(Usuario.id == usuario_id).with_for_update().execution_options(populate_existing=True)
    )
    if usuario is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "El usuario no existe.")
    usuario.creditos += datos.cantidad
    sesion.commit()
    return usuario
