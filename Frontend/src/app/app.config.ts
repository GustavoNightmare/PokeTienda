import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './interceptores/auth-interceptor';
import { ValidarUsuario } from './servicios/validar-usuario';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideRouter(routes),
    // Recupera la sesión guardada antes de que los guards evalúen las rutas.
    provideAppInitializer(() => inject(ValidarUsuario).restaurarSesion()),
  ],
};
