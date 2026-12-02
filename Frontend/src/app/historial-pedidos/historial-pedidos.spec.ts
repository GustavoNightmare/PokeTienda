import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HistorialPedidos } from './historial-pedidos';
import { ValidarUsuario } from '../servicios/validar-usuario';

describe('HistorialPedidos', () => {
  let fixture: ComponentFixture<HistorialPedidos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HistorialPedidos], providers: [provideRouter([])] }).compileComponents();
  });

  it('muestra solo los pedidos del usuario con sesión', async () => {
    TestBed.inject(ValidarUsuario).iniciarSesion('ash', 'pikachu123');
    fixture = TestBed.createComponent(HistorialPedidos);
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('PED-1001');
    expect(texto).not.toContain('PED-1002'); // pedido de Misty
  });

  it('muestra el estado vacío si el usuario no tiene pedidos', async () => {
    TestBed.inject(ValidarUsuario).iniciarSesion('admin', 'admin123');
    fixture = TestBed.createComponent(HistorialPedidos);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No tienes pedidos registrados');
  });
});
