import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { proveerServidorFalso } from '../../testing/servidor-falso';
import { adminGuard } from './admin-guard';
import { ValidarUsuario } from '../servicios/validar-usuario';

describe('adminGuard', () => {
  let usuarios: ValidarUsuario;
  let router: Router;

  const ejecutar = (url: string) =>
    TestBed.runInInjectionContext(() => adminGuard({} as never, { url } as never));

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), proveerServidorFalso()] });
    usuarios = TestBed.inject(ValidarUsuario);
    router = TestBed.inject(Router);
  });

  it('sin sesión redirige al login', () => {
    const resultado = ejecutar('/admin') as UrlTree;
    expect(router.serializeUrl(resultado)).toBe('/iniciar-sesion?volverA=%2Fadmin');
  });

  it('un cliente es enviado al catálogo', async () => {
    await usuarios.iniciarSesion('ash', 'pikachu123');
    const resultado = ejecutar('/admin') as UrlTree;
    expect(router.serializeUrl(resultado)).toBe('/catalogo');
  });

  it('el administrador puede entrar', async () => {
    await usuarios.iniciarSesion('admin', 'admin123');
    expect(ejecutar('/admin')).toBe(true);
  });
});
