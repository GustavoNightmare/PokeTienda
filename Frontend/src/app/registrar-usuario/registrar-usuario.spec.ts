import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { RegistrarUsuario } from './registrar-usuario';

describe('RegistrarUsuario', () => {
  let component: RegistrarUsuario;
  let fixture: ComponentFixture<RegistrarUsuario>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistrarUsuario],
      providers: [provideRouter(routes)],
    }).compileComponents();

    fixture = TestBed.createComponent(RegistrarUsuario);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  function completar(cambios: Record<string, string> = {}) {
    const datos = {
      usuario: 'entrenador', contrasena: 'ClaveDePrueba123',
      confirmacion: 'ClaveDePrueba123', nombre: 'Ash Ketchum',
      correo: 'ash@example.com', edad: '18', ...cambios,
    };
    for (const [campo, valor] of Object.entries(datos)) {
      const input = fixture.nativeElement.querySelector(`#${campo}`) as HTMLInputElement;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    }
    fixture.detectChanges();
  }

  function enviar() {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
  }

  it('rechaza los campos vacíos y muestra errores accesibles', () => {
    enviar();
    expect(fixture.nativeElement.querySelector('[aria-invalid="true"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).not.toContain('Registro simulado completado');
  });

  it.each<Record<string, string>>([
    { correo: 'correo-invalido' },
    { contrasena: '123', confirmacion: '123' },
    { confirmacion: 'otra-clave' },
    { nombre: '   ' },
    { usuario: '   ' },
    { edad: '-1' },
    { edad: '18.5' },
  ])('rechaza datos inválidos: %j', (cambios) => {
    completar(cambios);
    enviar();
    expect(fixture.nativeElement.querySelector('[aria-invalid="true"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).not.toContain('Registro simulado completado');
  });

  it('confirma la simulación y limpia las contraseñas', () => {
    completar();
    enviar();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Registro simulado completado');
    expect(fixture.nativeElement.querySelector('#contrasena').value).toBe('');
    expect(fixture.nativeElement.querySelector('#confirmacion').value).toBe('');
  });

  it('permite abrir el registro desde su ruta', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/RegistrarUsuario', RegistrarUsuario);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Regístrate');
  });
});
