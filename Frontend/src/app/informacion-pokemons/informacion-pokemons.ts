import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TraerCarrito } from '../servicios/traer-carrito';
import { TraerPokemons } from '../servicios/traer-pokemons';

@Component({
  imports: [DecimalPipe, RouterLink],
  selector: 'app-informacion-pokemons',
  styleUrl: './informacion-pokemons.css',
  templateUrl: './informacion-pokemons.html',
})
export class InformacionPokemons {
  private readonly route = inject(ActivatedRoute);
  private readonly catalogo = inject(TraerPokemons);
  protected readonly carrito = inject(TraerCarrito);

  private readonly pokemonId = signal(Number(this.route.snapshot.paramMap.get('id')));
  readonly pokemon = computed(() => this.catalogo.catalogoActivo().find((p) => p.id === this.pokemonId()));
  readonly cantidad = signal(1);
  readonly mensaje = signal<{ texto: string; error: boolean } | null>(null);

  cambiarCantidad(delta: number): void {
    const actual = this.pokemon();
    if (!actual) return;
    const siguiente = this.cantidad() + delta;
    if (siguiente < 1 || siguiente > actual.stock) return;
    this.cantidad.set(siguiente);
  }

  agregar(): void {
    const actual = this.pokemon();
    if (!actual) return;
    const res = this.carrito.agregar(actual, this.cantidad());
    this.mensaje.set({ texto: res.mensaje, error: !res.ok });
    if (res.ok) this.cantidad.set(1);
  }
}
