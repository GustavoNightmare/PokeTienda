import { TestBed } from '@angular/core/testing';
import { proveerServidorFalso } from '../../testing/servidor-falso';
import { CLAVE_TOKEN } from './api';
import { ValidarUsuario } from './validar-usuario';

describe('ValidarUsuario', () => {
  let service: ValidarUsuario;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [proveerServidorFalso()] });
    service = TestBed.inject(ValidarUsuario);
  });

  it('inicia sesión, guarda el token y expone el perfil sin contraseña', async () => {
    const res = await service.iniciarSesion(' ash ', 'pikachu123');
    expect(res.ok).toBe(true);
    expect(localStorage.getItem(CLAVE_TOKEN)).toBe('token-1');
    expect(service.usuarioActual()).toMatchObject({ usuario: 'ash', creditos: 1500, rol: 'cliente' });
    expect(service.usuarioActual()).not.toHaveProperty('contrasena');
    expect(service.esAdmin()).toBe(false);
  });

  it('muestra el mensaje del servidor si las credenciales son incorrectas', async () => {
    const res = await service.iniciarSesion('ash', 'mala');
    expect(res).toEqual({ ok: false, error: 'Usuario o contraseña incorrectos.' });
    expect(service.estaAutenticado()).toBe(false);
  });

  it('informa cuando el usuario ya existe al registrarse', async () => {
    const res = await service.registrar({ usuario: 'ASH', contrasena: 'ClaveValida123', nombre: 'Otro Ash', correo: 'otro@x.com', edad: 20 });
    expect(res.ok).toBe(false);
    expect(res.error).toBe('Ese nombre de usuario ya está registrado.');
  });

  it('registra una cuenta de cliente con el saldo inicial del servidor', async () => {
    const res = await service.registrar({ usuario: 'brock', contrasena: 'ClaveValida123', nombre: 'Brock', correo: 'brock@x.com', edad: 20 });
    expect(res.ok).toBe(true);
    expect(service.usuarioActual()).toMatchObject({ rol: 'cliente', creditos: 1000 });
  });

  it('restaura la sesión guardada y la limpia al cerrar sesión', async () => {
    localStorage.setItem(CLAVE_TOKEN, 'token-2');
    await service.restaurarSesion();
    expect(service.esAdmin()).toBe(true);
    service.cerrarSesion();
    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
    expect(service.usuarioActual()).toBeNull();
  });

  it('descarta un token que el servidor no reconoce', async () => {
    localStorage.setItem(CLAVE_TOKEN, 'token-999');
    await service.restaurarSesion();
    expect(service.estaAutenticado()).toBe(false);
    expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull();
  });
});
