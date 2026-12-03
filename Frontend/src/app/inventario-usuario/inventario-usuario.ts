import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TraerCompras } from '../servicios/traer-compras';
import { TraerPokemons } from '../servicios/traer-pokemons';
import { ValidarUsuario } from '../servicios/validar-usuario';

@Component({
  imports: [DecimalPipe, RouterLink],
  selector: 'app-inventario-usuario',
  styleUrl: './inventario-usuario.css',
  templateUrl: './inventario-usuario.html',
})
export class InventarioUsuario {
  protected readonly usuarioService = inject(ValidarUsuario);
  private readonly catalogoService = inject(TraerPokemons);
  private readonly comprasService = inject(TraerCompras);

  readonly coleccion = computed(() => {
    const catalogo = this.catalogoService.catalogo();
    const usuario = this.usuarioService.usuarioActual();
    const pedidos = usuario ? this.comprasService.obtenerPorUsuario(usuario.id) : [];
    return this.usuarioService.inventarioActual().map((item) => ({
      ...item,
      pokemon: catalogo.find((p) => p.id === item.pokemonId),
      entregas: pedidos.flatMap((pedido) => pedido.detalles
        .filter((detalle) => detalle.pokemonId === item.pokemonId)
        .map((detalle) => ({
          pedidoId: pedido.id,
          estado: pedido.estado,
          cantidad: detalle.cantidad,
        }))),
    }));
  });

  recargarDemo(): void {
    this.usuarioService.recargarCreditosDemo(500);
  }
}
