import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { RegistrarUsuario } from './registrar-usuario';
import { esperarRespuestas, proveerServidorFalso } from '../../testing/servidor-falso';

describe('RegistrarUsuario', () => {
  let component: RegistrarUsuario;
  let fixture: ComponentFixture<RegistrarUsuario>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistrarUsuario],
      providers: [provideRouter(routes), proveerServidorFalso()],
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

  async function enviar() {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await esperarRespuestas();
    fixture.detectChanges();
  }

  it('rechaza los campos vacíos y muestra errores accesibles', async () => {
    await enviar();
    expect(fixture.nativeElement.querySelector('[aria-invalid="true"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).not.toContain('Cuenta creada');
  });

  it.each<Record<string, string>>([
    { correo: 'correo-invalido' },
    { contrasena: '123', confirmacion: '123' },
    { confirmacion: 'otra-clave' },
    { nombre: '   ' },
    { nombre: 'Ash123' },
    { nombre: '123' },
    { nombre: 'Ash 💥' },
    { nombre: 'A' },
    { usuario: '   ' },
    { usuario: 'ash ketchum' },
    { usuario: 'ash@123' },
    { edad: '-1' },
    { edad: '18.5' },
    { edad: '1e2' },
    { edad: '+18' },
    { edad: 'abc' },
    { edad: '121' },
  ])('rechaza datos inválidos: %j', async (cambios) => {
    completar(cambios);
    await enviar();
    expect(fixture.nativeElement.querySelector('[aria-invalid="true"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).not.toContain('Cuenta creada');
  });

  it('crea la cuenta en el servidor y limpia las contraseñas', async () => {
    completar();
    await enviar();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Cuenta creada');
    expect(fixture.nativeElement.querySelector('#contrasena').value).toBe('');
    expect(fixture.nativeElement.querySelector('#confirmacion').value).toBe('');
  });

  it.each(['María José', 'Ana-María', "O'Connor", 'José Muñoz', 'Jose\u0301 Pérez'])('acepta nombres válidos: %s', async (nombre) => {
    completar({ nombre });
    await enviar();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Cuenta creada');
  });

  it.each([
    ['nombre', '5'], ['edad', 'e'], ['edad', '-'], ['edad', '.'], ['usuario', ' '],
  ])('bloquea caracteres no permitidos en %s: %s', (campo, texto) => {
    const input = fixture.nativeElement.querySelector(`#${campo}`) as HTMLInputElement;
    const evento = new InputEvent('beforeinput', { data: texto, inputType: 'insertText', cancelable: true, bubbles: true });
    input.dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(true);
  });

  it('bloquea pegar números en el nombre sin alterar el valor existente', () => {
    completar();
    const input = fixture.nativeElement.querySelector('#nombre') as HTMLInputElement;
    const evento = new Event('paste', { cancelable: true, bubbles: true });
    Object.defineProperty(evento, 'clipboardData', { value: { getData: () => 'Ash123' } });
    input.dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(true);
    expect(input.value).toBe('Ash Ketchum');
  });

  it('permite abrir el registro desde su ruta', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/registro', RegistrarUsuario);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Regístrate');
  });
});
