import { inject, Service, signal } from '@angular/core';
import { ItemCarrito } from '../interfaces/carrito';
import { Compras, DatosEntrega, DetalleCompra, EstadoPedido } from '../interfaces/compras';
import { Pokemon } from '../interfaces/pokemon';
import { Usuarios } from '../interfaces/usuarios';
import { TraerCarrito } from './traer-carrito';
import { TraerPokemons } from './traer-pokemons';
import { ValidarUsuario } from './validar-usuario';

const PEDIDOS_DE_PRUEBA: Compras[] = [
  {
    id: 'PED-1001',
    usuarioId: 1,
    nombreCliente: 'Ash Ketchum',
    usuarioCliente: 'ash',
    fecha: '2026-11-20',
    estado: 'Entregado',
    datosEntrega: {
      nombreDestinatario: 'Ash Ketchum',
      telefono: '3001234567',
      ciudad: 'Pueblo Paleta',
      direccion: 'Calle Principal #10',
      notas: 'Entregar en el laboratorio del Prof. Oak',
    },
    detalles: [
      {
        pokemonId: 25,
        nombre: 'Pikachu',
        imagen: '/images/pokemon/25.png',
        precioUnitario: 350,
        cantidad: 1,
        subtotal: 350,
      },
    ],
    total: 350,
  },
  {
    id: 'PED-1002',
    usuarioId: 99,
    nombreCliente: 'Misty Waterflower',
    usuarioCliente: 'misty',
    fecha: '2026-11-24',
    estado: 'En preparación',
    datosEntrega: {
      nombreDestinatario: 'Misty Waterflower',
      telefono: '3109876543',
      ciudad: 'Ciudad Celeste',
      direccion: 'Gimnasio Celeste #4',
    },
    detalles: [
      {
        pokemonId: 7,
        nombre: 'Squirtle',
        imagen: '/images/pokemon/7.png',
        precioUnitario: 300,
        cantidad: 2,
        subtotal: 600,
      },
    ],
    total: 600,
  },
];

/** Fecha AAAA-MM-DD según el reloj del usuario (toISOString usaría UTC y en Colombia adelantaría el día después de las 7 p. m.). */
export function fechaLocal(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

@Service()
export class TraerCompras {
  private readonly pedidosSignal = signal<Compras[]>([...PEDIDOS_DE_PRUEBA]);
  private readonly catalogoService = inject(TraerPokemons);
  private readonly usuarioService = inject(ValidarUsuario);
  private readonly carritoService = inject(TraerCarrito);

  readonly pedidos = this.pedidosSignal.asReadonly();

  obtenerPorUsuario(usuarioId: number): Compras[] {
    return this.pedidosSignal().filter((p) => p.usuarioId === usuarioId);
  }

  confirmarPedido(
    usuario: Usuarios,
    items: ItemCarrito[],
    datosEntrega: DatosEntrega
  ): { ok: boolean; error?: string; pedido?: Compras } {
    if (!items.length) {
      return { ok: false, error: 'Tu carrito está vacío.' };
    }

    // Validar contra el catálogo ACTUAL (stock, estado y precio vigente), no contra la copia del carrito.
    const lineas: { pokemon: Pokemon; cantidad: number }[] = [];
    for (const item of items) {
      const actual = this.catalogoService.obtenerPorId(item.pokemon.id);
      if (!actual || !actual.activo || actual.stock < item.cantidad) {
        return {
          ok: false,
          error: `No hay suficiente stock de ${item.pokemon.nombre} (disponible: ${actual?.activo ? actual.stock : 0}).`,
        };
      }
      lineas.push({ pokemon: actual, cantidad: item.cantidad });
    }

    const total = lineas.reduce((acc, linea) => acc + linea.pokemon.precio * linea.cantidad, 0);
    if (usuario.creditos < total) {
      return {
        ok: false,
        error: `Saldo insuficiente. Necesitas ${total} créditos y tienes ${usuario.creditos}.`,
      };
    }

    const descontado = this.usuarioService.descontarCreditos(total);
    if (!descontado) {
      return { ok: false, error: 'No fue posible descontar los créditos.' };
    }

    this.catalogoService.descontarStock(
      lineas.map((i) => ({ pokemonId: i.pokemon.id, cantidad: i.cantidad }))
    );

    const fecha = fechaLocal(new Date());
    const detalles: DetalleCompra[] = lineas.map((i) => ({
      pokemonId: i.pokemon.id,
      nombre: i.pokemon.nombre,
      imagen: i.pokemon.imagen,
      precioUnitario: i.pokemon.precio,
      cantidad: i.cantidad,
      subtotal: i.pokemon.precio * i.cantidad,
    }));

    const nuevoPedido: Compras = {
      id: `PED-${1001 + this.pedidosSignal().length}`,
      usuarioId: usuario.id,
      nombreCliente: usuario.nombre,
      usuarioCliente: usuario.usuario,
      fecha,
      estado: 'Confirmado',
      datosEntrega: { ...datosEntrega },
      detalles,
      total,
    };

    this.usuarioService.agregarAlInventario(usuario.id, detalles, fecha);

    this.pedidosSignal.update((lista) => [nuevoPedido, ...lista]);
    this.carritoService.vaciar();

    return { ok: true, pedido: nuevoPedido };
  }

  actualizarEstado(pedidoId: string, nuevoEstado: EstadoPedido): void {
    this.pedidosSignal.update((lista) =>
      lista.map((p) => (p.id === pedidoId ? { ...p, estado: nuevoEstado } : p))
    );
  }
}
