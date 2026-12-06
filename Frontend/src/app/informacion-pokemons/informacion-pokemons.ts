import { DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mensajeDeError } from '../servicios/api';
import { InsigniasTipo } from '../insignias-tipo/insignias-tipo';
import { BotonFavorito } from '../boton-favorito/boton-favorito';
import { fondoTipos, reproducirGrito, spriteDe, VarianteSprite } from '../servicios/multimedia';
import { TraerCarrito } from '../servicios/traer-carrito';
import { TraerPokemons } from '../servicios/traer-pokemons';

@Component({
  imports: [DecimalPipe, RouterLink, InsigniasTipo, BotonFavorito],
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

  // Vista del arte: sprite animado (frente, espalda, shiny) o la ilustración oficial.
  protected readonly fondo = fondoTipos;
  /** Solo se ofrecen las variantes que el Pokémon tiene guardadas en la base de datos. */
  readonly vistas = computed(() => {
    const p = this.pokemon();
    if (!p) return [];
    const opciones: { valor: VarianteSprite | 'arte'; texto: string }[] = [
      { valor: 'frente', texto: 'Animado' }, { valor: 'espalda', texto: 'Espalda' }, { valor: 'shiny', texto: 'Shiny' },
    ];
    return [...opciones.filter((o) => spriteDe(p, o.valor as VarianteSprite)), { valor: 'arte' as const, texto: 'Ilustración' }];
  });
  readonly vista = signal<VarianteSprite | 'arte'>('frente');
  readonly anchoSprite = signal(0);
  readonly saltando = signal(false);
  readonly multimedia = computed(() => !!this.pokemon()?.spriteFrente);
  readonly mostrarSprite = computed(() => this.multimedia() && this.vista() !== 'arte');
  readonly spriteActual = computed(() => {
    const p = this.pokemon();
    const v = this.vista();
    return p && v !== 'arte' ? spriteDe(p, v) ?? '' : '';
  });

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

  cambiarVista(vista: VarianteSprite | 'arte'): void {
    if (vista === this.vista()) return;
    this.anchoSprite.set(0);
    this.vista.set(vista);
  }

  /** Los sprites son pixel art pequeño (40–100 px): se amplían manteniendo el tamaño relativo entre Pokémon. */
  ajustarSprite(img: HTMLImageElement): void {
    this.anchoSprite.set(Math.min(Math.round(img.naturalWidth * 2.6), 300));
  }

  escucharGrito(): void {
    const p = this.pokemon();
    if (!p) return;
    reproducirGrito(p.grito, 0.5);
    this.saltando.set(false);
    requestAnimationFrame(() => this.saltando.set(true));
    setTimeout(() => this.saltando.set(false), 500);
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
