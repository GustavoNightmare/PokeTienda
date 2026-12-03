import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { InventarioUsuario } from './inventario-usuario';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { TraerCompras } from '../servicios/traer-compras';
import { TraerPokemons } from '../servicios/traer-pokemons';

describe('InventarioUsuario', () => {
  let fixture: ComponentFixture<InventarioUsuario>;
  let usuarios: ValidarUsuario;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [InventarioUsuario], providers: [provideRouter([])] }).compileComponents();
    usuarios = TestBed.inject(ValidarUsuario);
    usuarios.iniciarSesion('ash', 'pikachu123');
    fixture = TestBed.createComponent(InventarioUsuario);
    await fixture.whenStable();
  });

  it('muestra los Pokémon adquiridos por el usuario', () => {
    expect(fixture.nativeElement.querySelector('.inv-card h2')?.textContent).toContain('Pikachu');
    expect(fixture.nativeElement.querySelector('.delivery-status')?.textContent).toContain('Entregado');
  });

  it('muestra compras confirmadas y actualiza sus estados sin duplicar cantidades', async () => {
    const compras = TestBed.inject(TraerCompras);
    const pokemon = TestBed.inject(TraerPokemons).obtenerPorId(25)!;
    const res = compras.confirmarPedido(usuarios.usuarioActual()!, [{ pokemon, cantidad: 2 }], {
      nombreDestinatario: 'Ash', telefono: '3001234567', ciudad: 'Paleta', direccion: 'Calle 1',
    });
    expect(res.ok).toBe(true);
    await fixture.whenStable();
    const html: HTMLElement = fixture.nativeElement;
    expect(html.querySelectorAll('.inv-card').length).toBe(1);
    expect(html.querySelector('.qty-badge')?.textContent).toBe('×3');
    expect(html.querySelector('.inv-deliveries')?.textContent).toContain('Confirmado · ×2');
    expect(html.querySelector('.inv-deliveries')?.textContent).toContain('Entregado · ×1');

    compras.actualizarEstado(res.pedido!.id, 'En preparación');
    await fixture.whenStable();
    expect(html.querySelector('.inv-deliveries')?.textContent).toContain('En preparación · ×2');
    compras.actualizarEstado(res.pedido!.id, 'Entregado');
    await fixture.whenStable();
    expect(html.querySelector('.inv-deliveries')?.textContent).toContain('Entregado · ×2');
    expect(html.querySelector('.qty-badge')?.textContent).toBe('×3');
  });

  it('no muestra inventario ni estados de pedidos de otras cuentas', async () => {
    usuarios.iniciarSesion('admin', 'admin123');
    await fixture.whenStable();
    expect(fixture.componentInstance.coleccion()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.delivery-status')).toBeNull();
    usuarios.cerrarSesion();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Inicia sesión para ver tu inventario');
  });

  it('el botón demo suma 500 créditos', async () => {
    const antes = usuarios.usuarioActual()!.creditos;
    fixture.nativeElement.querySelector('.credits-box button').click();
    await fixture.whenStable();
    expect(usuarios.usuarioActual()!.creditos).toBe(antes + 500);
  });
});
