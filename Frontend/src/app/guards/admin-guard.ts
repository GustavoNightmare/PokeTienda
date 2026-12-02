import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ValidarUsuario } from '../servicios/validar-usuario';

/** Permite entrar solo al perfil Administrador de catálogo. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const usuarioService = inject(ValidarUsuario);
  const router = inject(Router);

  if (usuarioService.esAdmin()) return true;
  if (!usuarioService.estaAutenticado()) {
    return router.createUrlTree(['/iniciar-sesion'], { queryParams: { volverA: state.url } });
  }
  return router.createUrlTree(['/catalogo']);
};
