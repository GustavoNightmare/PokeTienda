import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL, CLAVE_TOKEN } from '../servicios/api';
import { ValidarUsuario } from '../servicios/validar-usuario';

/** Añade el token a las peticiones de la API y cierra la sesión si el servidor la rechaza (401). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const injector = inject(Injector);
  const token = localStorage.getItem(CLAVE_TOKEN);
  const esApi = req.url.startsWith(API_URL);
  const peticion = token && esApi ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(peticion).pipe(
    catchError((error: unknown) => {
      // Las rutas /auth/* manejan su propio 401 (credenciales incorrectas o sesión restaurada inválida).
      const esAuth = req.url.includes('/auth/');
      if (error instanceof HttpErrorResponse && error.status === 401 && token && esApi && !esAuth) {
        injector.get(ValidarUsuario).cerrarSesion();
        const router = injector.get(Router);
        router.navigate(['/iniciar-sesion'], { queryParams: { volverA: router.url } }).catch(() => false);
      }
      return throwError(() => error);
    })
  );
};
