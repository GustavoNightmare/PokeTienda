import { TestBed } from '@angular/core/testing';
import { fechaLocal, TraerCompras } from './traer-compras';
import { TraerCarrito } from './traer-carrito';
import { TraerPokemons } from './traer-pokemons';
import { ValidarUsuario } from './validar-usuario';

describe('TraerCompras', () => {
  let service: TraerCompras;
  let carrito: TraerCarrito;
  let catalogo: TraerPokemons;
  let usuarios: ValidarUsuario;
  const entrega = { nombreDestinatario: 'Ash', telefono: '3001234567', ciudad: 'Popayán', direccion: 'Calle 5 # 4-20' };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TraerCompras);
    carrito = TestBed.inject(TraerCarrito);
    catalogo = TestBed.inject(TraerPokemons);
    usuarios = TestBed.inject(ValidarUsuario);
    usuarios.iniciarSesion('ash', 'pikachu123');
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('registra el precio VIGENTE del catálogo aunque el carrito tenga uno viejo', () => {
    carrito.agregar(catalogo.obtenerPorId(25)!, 2); // Pikachu a 350
    catalogo.actualizarPokemon(25, { precio: 400 }); // el admin sube el precio
    const res = service.confirmarPedido(usuarios.usuarioActual()!, carrito.items(), entrega);
    expect(res.ok).toBe(true);
    expect(res.pedido!.detalles[0].precioUnitario).toBe(400);
    expect(res.pedido!.total).toBe(800);
  });

  it('descuenta stock y créditos y vacía el carrito', () => {
    carrito.agregar(catalogo.obtenerPorId(4)!, 2); // Charmander 320, stock 5
    service.confirmarPedido(usuarios.usuarioActual()!, carrito.items(), entrega);
    expect(catalogo.obtenerPorId(4)!.stock).toBe(3);
    expect(usuarios.usuarioActual()!.creditos).toBe(1500 - 640);
    expect(carrito.items().length).toBe(0);
  });

  it('no permite comprar más de lo disponible', () => {
    carrito.agregar(catalogo.obtenerPorId(4)!, 3);
    catalogo.ajustarStock(4, -4); // quedan 1
    const res = service.confirmarPedido(usuarios.usuarioActual()!, carrito.items(), entrega);
    expect(res.ok).toBe(false);
  });

  it('fechaLocal usa la fecha del reloj local, no la UTC', () => {
    // 28 de nov. a las 11 p. m. hora local => debe seguir siendo 28
    expect(fechaLocal(new Date(2026, 10, 28, 23, 0))).toBe('2026-11-28');
  });
});
