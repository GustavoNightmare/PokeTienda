import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { esperarRespuestas, proveerServidorFalso } from '../../testing/servidor-falso';
import { HistorialPedidos } from './historial-pedidos';
import { ValidarUsuario } from '../servicios/validar-usuario';

describe('HistorialPedidos', () => {
  let fixture: ComponentFixture<HistorialPedidos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistorialPedidos], providers: [provideRouter([]), proveerServidorFalso()],
    }).compileComponents();
  });

  async function abrirComo(usuario: string, contrasena: string) {
    await TestBed.inject(ValidarUsuario).iniciarSesion(usuario, contrasena);
    fixture = TestBed.createComponent(HistorialPedidos);
    await esperarRespuestas();
    await fixture.whenStable();
  }

  it('muestra solo los pedidos del usuario con sesión', async () => {
    await abrirComo('ash', 'pikachu123');
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('PED-1001');
    expect(texto).not.toContain('PED-1002'); // pedido de Misty
  });

  it('muestra el estado vacío si el usuario no tiene pedidos', async () => {
    await abrirComo('admin', 'admin123');
    expect(fixture.nativeElement.textContent).toContain('No tienes pedidos registrados');
  });
});
