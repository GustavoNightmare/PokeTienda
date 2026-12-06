import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ItemCarrito } from '../interfaces/carrito';
import { Compras, DatosEntrega, EstadoPedido } from '../interfaces/compras';
import { Usuarios } from '../interfaces/usuarios';
import { API_URL, mensajeDeError, nuevaClave, Resultado } from './api';
import { TraerCarrito } from './traer-carrito';
import { TraerPokemons } from './traer-pokemons';
import { ValidarUsuario } from './validar-usuario';

/** Pedidos: confirmación de compras, historial del cliente y vista administrativa. */
@Service()
export class TraerCompras {
  private readonly http = inject(HttpClient);
  private readonly catalogoService = inject(TraerPokemons);
  private readonly usuarioService = inject(ValidarUsuario);
  private readonly carritoService = inject(TraerCarrito);

  private readonly pedidosSignal = signal<Compras[]>([]);
  private readonly misPedidosSignal = signal<Compras[]>([]);
  /** Se reutiliza si la confirmación falla por red, para que el servidor no la procese dos veces. */
  private claveIntento: string | null = null;

  /** Todos los pedidos (solo administrador). */
  readonly pedidos = this.pedidosSignal.asReadonly();
  /** Pedidos del usuario con sesión iniciada. */
  readonly misPedidos = this.misPedidosSignal.asReadonly();

  async cargarMisPedidos(): Promise<Resultado> {
    try {
      this.misPedidosSignal.set(await firstValueFrom(this.http.get<Compras[]>(`${API_URL}/pedidos/mios`)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo cargar tu historial de pedidos.') };
    }
  }

  async cargarTodos(): Promise<Resultado> {
    try {
      this.pedidosSignal.set(await firstValueFrom(this.http.get<Compras[]>(`${API_URL}/pedidos`)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudieron cargar los pedidos.') };
    }
  }

  /**
   * Envía solo los ids y cantidades: el servidor valida stock y saldo, calcula el total
   * y registra todo en una transacción.
   */
  async confirmarPedido(
    _usuario: Usuarios,
    items: ItemCarrito[],
    datosEntrega: DatosEntrega
  ): Promise<Resultado & { pedido?: Compras }> {
    if (!items.length) return { ok: false, error: 'Tu carrito está vacío.' };
    this.claveIntento ??= nuevaClave();

    try {
      const pedido = await firstValueFrom(
        this.http.post<Compras>(`${API_URL}/pedidos`, {
          items: items.map((item) => ({ pokemonId: item.pokemon.id, cantidad: item.cantidad })),
          datosEntrega: { ...datosEntrega, notas: datosEntrega.notas?.trim() || null },
          claveIdempotencia: this.claveIntento,
        })
      );
      this.claveIntento = null;
      this.misPedidosSignal.update((lista) => [pedido, ...lista.filter((p) => p.id !== pedido.id)]);
      this.carritoService.vaciar();
      await Promise.allSettled([
        this.usuarioService.refrescarPerfil(),
        this.usuarioService.cargarInventario(),
        this.recargarCatalogo(),
      ]);
      return { ok: true, pedido };
    } catch (error) {
      const rechazoDelServidor = error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500;
      if (rechazoDelServidor) {
        // El servidor no creó el pedido: el próximo intento es una compra nueva.
        this.claveIntento = null;
        // Stock o saldo pudieron cambiar: se actualizan catálogo, carrito y saldo.
        await Promise.allSettled([this.usuarioService.refrescarPerfil(), this.recargarCatalogo()]);
      }
      return { ok: false, error: mensajeDeError(error, 'No se pudo confirmar el pedido.') };
    }
  }

  async actualizarEstado(pedidoId: number, nuevoEstado: EstadoPedido): Promise<Resultado> {
    try {
      const pedido = await firstValueFrom(
        this.http.patch<Compras>(`${API_URL}/pedidos/${pedidoId}/estado`, { estado: nuevoEstado })
      );
      this.pedidosSignal.update((lista) => lista.map((p) => (p.id === pedidoId ? pedido : p)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo cambiar el estado del pedido.') };
    }
  }

  private async recargarCatalogo(): Promise<void> {
    await firstValueFrom(this.catalogoService.obtenerPokemons());
  }
}
