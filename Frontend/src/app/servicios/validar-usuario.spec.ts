import { TestBed } from '@angular/core/testing';
import { ValidarUsuario } from './validar-usuario';

describe('ValidarUsuario', () => {
  let service: ValidarUsuario;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ValidarUsuario);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it.each([
    { nombre: 'Ash123' }, { nombre: ' ' }, { edad: -1 }, { edad: 121 },
    { edad: 18.5 }, { edad: NaN }, { edad: Infinity },
    { usuario: 'ash prueba' }, { correo: 'sin-correo' }, { contrasena: '        ' },
  ])('rechaza datos inválidos aunque no pasen por el formulario: %j', (cambios) => {
    const resultado = service.registrar({
      usuario: 'entrenador', nombre: 'María José', edad: 18,
      correo: 'maria@example.com', contrasena: 'ClaveValida123', ...cambios,
    });
    expect(resultado.ok).toBe(false);
    expect(service.estaAutenticado()).toBe(false);
  });
});
