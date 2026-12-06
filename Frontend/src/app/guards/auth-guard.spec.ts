import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { proveerServidorFalso } from '../../testing/servidor-falso';
import { authGuard } from './auth-guard';
import { ValidarUsuario } from '../servicios/validar-usuario';

describe('authGuard', () => {
  let usuarios: ValidarUsuario;
  let router: Router;

  const ejecutar = (url: string) =>
    TestBed.runInInjectionContext(() => authGuard({} as never, { url } as never));

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), proveerServidorFalso()] });
    usuarios = TestBed.inject(ValidarUsuario);
    router = TestBed.inject(Router);
  });

  it('sin sesión redirige al login guardando la ruta de regreso', () => {
    const resultado = ejecutar('/pedidos') as UrlTree;
    expect(router.serializeUrl(resultado)).toBe('/iniciar-sesion?volverA=%2Fpedidos');
  });

  it('con sesión iniciada deja pasar', async () => {
    await usuarios.iniciarSesion('ash', 'pikachu123');
    expect(ejecutar('/pedidos')).toBe(true);
  });
});
