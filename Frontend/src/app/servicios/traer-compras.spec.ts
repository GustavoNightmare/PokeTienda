import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { proveerServidorFalso, servidor } from '../../testing/servidor-falso';
import { TraerCarrito } from './traer-carrito';
import { TraerCompras } from './traer-compras';
import { TraerPokemons } from './traer-pokemons';
import { ValidarUsuario } from './validar-usuario';

describe('TraerCompras', () => {
  let service: TraerCompras;
  let carrito: TraerCarrito;
  let catalogo: TraerPokemons;
  let usuarios: ValidarUsuario;
  const entrega = { nombreDestinatario: 'Ash', telefono: '3001234567', ciudad: 'Popayán', direccion: 'Calle 5 # 4-20' };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [proveerServidorFalso()] });
    service = TestBed.inject(TraerCompras);
    carrito = TestBed.inject(TraerCarrito);
    catalogo = TestBed.inject(TraerPokemons);
    usuarios = TestBed.inject(ValidarUsuario);
    await usuarios.iniciarSesion('ash', 'pikachu123');
    await firstValueFrom(catalogo.obtenerPokemons());
  });

  it('el servidor registra el precio VIGENTE aunque el carrito tenga uno viejo', async () => {
    carrito.agregar(catalogo.obtenerPorId(25)!, 2); // Pikachu a 350 en el carrito
    servidor.pokemons.find((p) => p.id === 25)!.precio = 400; // el admin sube el precio
    const res = await service.confirmarPedido(usuarios.usuarioActual()!, carrito.items(), entrega);
    expect(res.ok).toBe(true);
    expect(res.pedido!.detalles[0].precioUnitario).toBe(400);
    expect(res.pedido!.total).toBe(800);
  });

  it('actualiza stock, saldo, inventario e historial y vacía el carrito', async () => {
    carrito.agregar(catalogo.obtenerPorId(4)!, 2); // Charmander 320, stock 5
    const res = await service.confirmarPedido(usuarios.usuarioActual()!, carrito.items(), entrega);
    expect(res.ok).toBe(true);
    expect(catalogo.obtenerPorId(4)!.stock).toBe(3);
    expect(usuarios.usuarioActual()!.creditos).toBe(1500 - 640);
    expect(usuarios.inventarioActual().find((i) => i.pokemonId === 4)?.cantidad).toBe(2);
    expect(service.misPedidos()[0].codigo).toBe(res.pedido!.codigo);
    expect(carrito.items().length).toBe(0);
  });

  it('muestra el rechazo por stock y ajusta el carrito al stock real', async () => {
    carrito.agregar(catalogo.obtenerPorId(4)!, 3);
    servidor.pokemons.find((p) => p.id === 4)!.stock = 1; // otro cliente compró antes
    const res = await service.confirmarPedido(usuarios.usuarioActual()!, carrito.items(), entrega);
    expect(res.ok).toBe(false);
    expect(res.error).toBe('No hay suficiente stock de Charmander (disponible: 1).');
    expect(carrito.cantidadDe(4)).toBe(1);
  });

  it('muestra el rechazo por saldo insuficiente', async () => {
    carrito.agregar(catalogo.obtenerPorId(3)!, 2); // 1600 > 1500
    const res = await service.confirmarPedido(usuarios.usuarioActual()!, carrito.items(), entrega);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('Saldo insuficiente');
  });

  it('reutiliza la clave al reintentar tras un error de red: no cobra dos veces', async () => {
    carrito.agregar(catalogo.obtenerPorId(25)!, 1);
    servidor.perderSiguienteRespuesta = true;
    const fallo = await service.confirmarPedido(usuarios.usuarioActual()!, carrito.items(), entrega);
    expect(fallo.ok).toBe(false);
    expect(fallo.error).toContain('No se pudo conectar');

    const reintento = await service.confirmarPedido(usuarios.usuarioActual()!, carrito.items(), entrega);
    expect(reintento.ok).toBe(true);
    expect(servidor.pedidos.filter((p) => p.usuarioId === 1)).toHaveLength(2); // PED-1001 + uno nuevo
    expect(usuarios.usuarioActual()!.creditos).toBe(1500 - 350);
  });

  it('no envía un carrito vacío', async () => {
    const res = await service.confirmarPedido(usuarios.usuarioActual()!, [], entrega);
    expect(res).toEqual({ ok: false, error: 'Tu carrito está vacío.' });
  });
});
