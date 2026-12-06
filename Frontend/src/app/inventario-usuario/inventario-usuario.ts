import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InsigniasTipo } from '../insignias-tipo/insignias-tipo';
import { fondoTipos } from '../servicios/multimedia';
import { TraerCompras } from '../servicios/traer-compras';
import { ValidarUsuario } from '../servicios/validar-usuario';

@Component({
  imports: [DecimalPipe, RouterLink, InsigniasTipo],
  selector: 'app-inventario-usuario',
  styleUrl: './inventario-usuario.css',
  templateUrl: './inventario-usuario.html',
})
export class InventarioUsuario {
  protected readonly usuarioService = inject(ValidarUsuario);
  private readonly comprasService = inject(TraerCompras);

  readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  readonly error = signal('');
  readonly cambiando = signal<number | null>(null);
  readonly mensajeMascota = signal<{ texto: string; error: boolean } | null>(null);
  readonly lleno = computed(() => this.usuarioService.acompanantes().length >= this.usuarioService.maxAcompanantes);
  protected readonly fondo = fondoTipos;

  readonly coleccion = computed(() => {
    const pedidos = this.comprasService.misPedidos();
    return this.usuarioService.inventarioActual().map((item) => ({
      ...item,
      entregas: pedidos.flatMap((pedido) => pedido.detalles
        .filter((detalle) => detalle.pokemonId === item.pokemonId)
        .map((detalle) => ({
          pedidoId: pedido.codigo,
          estado: pedido.estado,
          cantidad: detalle.cantidad,
        }))),
    }));
  });

  constructor() {
    this.cargar();
  }

  async alternarMascota(pokemonId: number, activo: boolean): Promise<void> {
    this.cambiando.set(pokemonId);
    const res = await this.usuarioService.cambiarAcompanante(pokemonId, activo);
    this.cambiando.set(null);
    const nombre = this.usuarioService.inventarioActual().find((i) => i.pokemonId === pokemonId)?.pokemon.nombre ?? 'Tu Pokémon';
    this.mensajeMascota.set(res.ok
      ? { texto: activo ? `¡${nombre}, yo te elijo! Ya está paseando por la tienda.` : `${nombre} volvió a su Pokébola.`, error: false }
      : { texto: res.error ?? 'No se pudo cambiar tu acompañante.', error: true });
  }

  async cargar(): Promise<void> {
    this.estado.set('cargando');
    const [inventario, pedidos] = await Promise.all([
      this.usuarioService.cargarInventario(),
      this.comprasService.cargarMisPedidos(),
      this.usuarioService.refrescarPerfil().catch(() => undefined),
    ]);
    const fallo = [inventario, pedidos].find((r) => !r.ok);
    this.error.set(fallo?.error ?? '');
    this.estado.set(fallo ? 'error' : 'listo');
  }
}
