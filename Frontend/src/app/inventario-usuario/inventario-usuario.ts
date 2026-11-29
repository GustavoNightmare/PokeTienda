import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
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

  readonly coleccion = computed(() => {
    const catalogo = this.catalogoService.catalogo();
    return this.usuarioService.inventarioActual().map((item) => ({
      ...item,
      pokemon: catalogo.find((p) => p.id === item.pokemonId),
    }));
  });

  recargarDemo(): void {
    this.usuarioService.recargarCreditosDemo(500);
  }
}
