import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { firstValueFrom, map, Observable, tap, timer } from 'rxjs';
import { Pokemon, PokemonEntrada } from '../interfaces/pokemon';
import { API_URL, mensajeDeError, Resultado } from './api';
import { TraerCarrito } from './traer-carrito';

const copiar = (pokemon: Pokemon): Pokemon => ({ ...pokemon, tipos: [...pokemon.tipos] });

/** Catálogo de Pokémon servido por la API (GET/POST/PUT/PATCH/DELETE /api/pokemons). */
@Service()
export class TraerPokemons {
  private readonly http = inject(HttpClient);
  private readonly carrito = inject(TraerCarrito);
  private readonly catalogoSignal = signal<Pokemon[]>([]);

  readonly catalogo = this.catalogoSignal.asReadonly();
  readonly catalogoActivo = computed(() => this.catalogoSignal().filter((p) => p.activo));

  /** Catálogo público (solo Pokémon activos). simularError sirve para demostrar el estado de error. */
  obtenerPokemons(simularError = false): Observable<Pokemon[]> {
    if (simularError) {
      return timer(250).pipe(map(() => { throw new Error('Error de conexión simulado.'); }));
    }
    return this.http.get<Pokemon[]>(`${API_URL}/pokemons`).pipe(
      tap((lista) => {
        this.catalogoSignal.set(lista.map(copiar));
        // El carrito guarda copias: se actualizan precio y stock con los datos del servidor.
        this.carrito.sincronizarConCatalogo(lista);
      }),
      map((lista) => lista.map(copiar))
    );
  }

  /** Catálogo completo, incluidos los deshabilitados (solo administrador). */
  async cargarTodos(): Promise<Resultado> {
    try {
      const lista = await firstValueFrom(
        this.http.get<Pokemon[]>(`${API_URL}/pokemons`, { params: { incluirInactivos: true } })
      );
      this.catalogoSignal.set(lista.map(copiar));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo cargar el catálogo.') };
    }
  }

  /** Detalle de un Pokémon (sirve al abrir /catalogo/:id directamente). */
  cargarPorId(id: number): Observable<Pokemon> {
    return this.http.get<Pokemon>(`${API_URL}/pokemons/${id}`).pipe(tap((p) => this.reemplazar(p)), map(copiar));
  }

  obtenerPorId(id: number): Pokemon | undefined {
    const encontrado = this.catalogoSignal().find((p) => p.id === id);
    return encontrado ? copiar(encontrado) : undefined;
  }

  agregarPokemon(nuevo: PokemonEntrada): Promise<Resultado & { pokemon?: Pokemon }> {
    return this.ejecutar(this.http.post<Pokemon>(`${API_URL}/pokemons`, nuevo), 'No se pudo agregar el Pokémon.');
  }

  actualizarPokemon(id: number, cambios: Omit<PokemonEntrada, 'id'>): Promise<Resultado & { pokemon?: Pokemon }> {
    return this.ejecutar(this.http.put<Pokemon>(`${API_URL}/pokemons/${id}`, cambios), 'No se pudo actualizar el Pokémon.');
  }

  ajustarStock(id: number, delta: number): Promise<Resultado & { pokemon?: Pokemon }> {
    return this.ejecutar(this.http.patch<Pokemon>(`${API_URL}/pokemons/${id}/stock`, { delta }), 'No se pudo ajustar el stock.');
  }

  cambiarEstado(id: number, activo: boolean): Promise<Resultado & { pokemon?: Pokemon }> {
    return this.ejecutar(this.http.patch<Pokemon>(`${API_URL}/pokemons/${id}/estado`, { activo }), 'No se pudo cambiar el estado.');
  }

  async eliminarPokemon(id: number): Promise<Resultado> {
    try {
      await firstValueFrom(this.http.delete<void>(`${API_URL}/pokemons/${id}`));
      this.catalogoSignal.update((lista) => lista.filter((p) => p.id !== id));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo eliminar el Pokémon.') };
    }
  }

  private async ejecutar(peticion: Observable<Pokemon>, porDefecto: string): Promise<Resultado & { pokemon?: Pokemon }> {
    try {
      const pokemon = await firstValueFrom(peticion);
      this.reemplazar(pokemon);
      return { ok: true, pokemon: copiar(pokemon) };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, porDefecto) };
    }
  }

  private reemplazar(pokemon: Pokemon): void {
    this.catalogoSignal.update((lista) => {
      const existe = lista.some((p) => p.id === pokemon.id);
      const nueva = existe ? lista.map((p) => (p.id === pokemon.id ? copiar(pokemon) : p)) : [...lista, copiar(pokemon)];
      return nueva.sort((a, b) => a.id - b.id);
    });
  }
}
