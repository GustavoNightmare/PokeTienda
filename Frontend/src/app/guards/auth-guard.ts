import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ValidarUsuario } from '../servicios/validar-usuario';

/** Permite entrar solo si hay una sesión iniciada; si no, envía al login y recuerda a dónde quería ir. */
export const authGuard: CanActivateFn = (_route, state) => {
  const usuarioService = inject(ValidarUsuario);
  const router = inject(Router);

  if (usuarioService.estaAutenticado()) return true;
  return router.createUrlTree(['/iniciar-sesion'], { queryParams: { volverA: state.url } });
};
