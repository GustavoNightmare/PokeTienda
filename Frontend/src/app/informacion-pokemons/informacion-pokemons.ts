import { DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mensajeDeError } from '../servicios/api';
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
  readonly estado = signal<'cargando' | 'listo' | 'no-encontrado' | 'error'>('cargando');
  readonly error = signal('');
  readonly cantidad = signal(1);
  readonly mensaje = signal<{ texto: string; error: boolean } | null>(null);

  constructor() {
    // Siempre se consulta el servidor para mostrar el stock y precio vigentes.
    this.catalogo.cargarPorId(this.pokemonId()).pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe({
      next: () => this.estado.set('listo'),
      error: (err: unknown) => {
        const noExiste = err instanceof HttpErrorResponse && (err.status === 404 || err.status === 422);
        this.error.set(mensajeDeError(err, 'No se pudo cargar el Pokémon.'));
        this.estado.set(noExiste ? 'no-encontrado' : 'error');
      },
    });
  }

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
