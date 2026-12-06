import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { esperarRespuestas, proveerServidorFalso, servidor } from '../../testing/servidor-falso';
import { TraerCompras } from '../servicios/traer-compras';
import { TraerPokemons } from '../servicios/traer-pokemons';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { InventarioUsuario } from './inventario-usuario';

describe('InventarioUsuario', () => {
  let fixture: ComponentFixture<InventarioUsuario>;
  let usuarios: ValidarUsuario;
  const listo = async () => { await esperarRespuestas(); await fixture.whenStable(); };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InventarioUsuario], providers: [provideRouter([]), proveerServidorFalso()],
    }).compileComponents();
    usuarios = TestBed.inject(ValidarUsuario);
    await usuarios.iniciarSesion('ash', 'pikachu123');
    fixture = TestBed.createComponent(InventarioUsuario);
    await listo();
  });

  it('muestra los Pokémon adquiridos por el usuario', () => {
    expect(fixture.nativeElement.querySelector('.inv-card h2')?.textContent).toContain('Pikachu');
    expect(fixture.nativeElement.querySelector('.delivery-status')?.textContent).toContain('Entregado');
  });

  it('muestra compras confirmadas y actualiza sus estados sin duplicar cantidades', async () => {
    const compras = TestBed.inject(TraerCompras);
    const pokemon = (await firstValueFrom(TestBed.inject(TraerPokemons).obtenerPokemons())).find((p) => p.id === 25)!;
    const res = await compras.confirmarPedido(usuarios.usuarioActual()!, [{ pokemon, cantidad: 2 }], {
      nombreDestinatario: 'Ash', telefono: '3001234567', ciudad: 'Paleta', direccion: 'Calle 1',
    });
    expect(res.ok).toBe(true);
    await listo();
    const html: HTMLElement = fixture.nativeElement;
    expect(html.querySelectorAll('.inv-card').length).toBe(1);
    expect(html.querySelector('.qty-badge')?.textContent).toBe('×3');
    expect(html.querySelector('.inv-deliveries')?.textContent).toContain('Confirmado · ×2');
    expect(html.querySelector('.inv-deliveries')?.textContent).toContain('Entregado · ×1');
    expect(html.querySelector('.inv-deliveries')?.textContent).toContain(res.pedido!.codigo);
  });

  it('no muestra inventario de otras cuentas y pide sesión al cerrarla', async () => {
    await usuarios.iniciarSesion('admin', 'admin123');
    await fixture.componentInstance.cargar();
    await listo();
    expect(fixture.componentInstance.coleccion()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.delivery-status')).toBeNull();
    usuarios.cerrarSesion();
    await listo();
    expect(fixture.nativeElement.textContent).toContain('Inicia sesión para ver tu inventario');
  });

  it('el cliente no tiene un botón para recargarse créditos', () => {
    expect(fixture.nativeElement.querySelector('.credits-box button')).toBeNull();
    expect(fixture.nativeElement.querySelector('.credits-value')?.textContent).toContain('1,500');
  });

  it('saca y guarda un Pokémon de la Pokébola desde su tarjeta', async () => {
    const boton = () => fixture.nativeElement.querySelector('.pet-btn') as HTMLButtonElement;
    expect(boton().textContent).toContain('Sacar de la Pokébola');
    boton().click();
    await listo();
    expect(boton().getAttribute('aria-pressed')).toBe('true');
    expect(fixture.nativeElement.querySelector('.out-badge')?.textContent).toContain('Paseando');
    expect(fixture.nativeElement.querySelector('.pets-bar')?.textContent).toContain('1/3');
    expect(fixture.nativeElement.querySelector('.pets-msg')?.textContent).toContain('¡Pikachu, yo te elijo!');
    boton().click();
    await listo();
    expect(boton().getAttribute('aria-pressed')).toBe('false');
  });

  it('con 3 acompañantes los demás botones quedan deshabilitados', async () => {
    for (const pokemonId of [1, 4, 7]) {
      servidor.inventario.push({ usuarioId: 1, pokemonId, cantidad: 1, ultimaCompra: '2026-12-01', acompanante: true });
    }
    await fixture.componentInstance.cargar();
    await listo();
    const pikachu = [...fixture.nativeElement.querySelectorAll('.inv-card')].find((c: Element) => c.textContent?.includes('Pikachu')) as HTMLElement;
    const boton = pikachu.querySelector('.pet-btn') as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain('Pokébolas llenas');
  });
});
