import { computed, Service, signal } from '@angular/core';
import { map, Observable, timer } from 'rxjs';
import { Pokemon } from '../interfaces/pokemon';

// Datos académicos de demostración: no representan precios ni inventario reales.
const POKEMONS_DE_PRUEBA: readonly Pokemon[] = [
  { id: 25, nombre: 'Pikachu', tipos: ['Eléctrico'], precio: 350, stock: 12,
    ilustracion: 'pikachu', imagen: '/images/pokemon/25.png', descripcion: 'Un compañero eléctrico lleno de energía.', activo: true },
  { id: 1, nombre: 'Bulbasaur', tipos: ['Planta', 'Veneno'], precio: 300, stock: 8,
    ilustracion: 'bulbasaur', imagen: '/images/pokemon/1.png', descripcion: 'Lleva una semilla que crece junto a él.', activo: true },
  { id: 4, nombre: 'Charmander', tipos: ['Fuego'], precio: 320, stock: 5,
    ilustracion: 'charmander', imagen: '/images/pokemon/4.png', descripcion: 'La llama de su cola refleja su vitalidad.', activo: true },
  { id: 7, nombre: 'Squirtle', tipos: ['Agua'], precio: 300, stock: 9,
    ilustracion: 'squirtle', imagen: '/images/pokemon/7.png', descripcion: 'Pequeño, curioso y protegido por su caparazón.', activo: true },
  { id: 94, nombre: 'Gengar', tipos: ['Fantasma', 'Veneno'], precio: 650, stock: 0,
    ilustracion: 'gengar', imagen: '/images/pokemon/94.png', descripcion: 'Un Pokémon travieso que se esconde entre las sombras.', activo: true },
  { id: 133, nombre: 'Eevee', tipos: ['Normal'], precio: 400, stock: 6,
    ilustracion: 'eevee', imagen: '/images/pokemon/133.png', descripcion: 'Un compañero de grandes posibilidades.', activo: true },
];

@Service()
export class TraerPokemons {
  private readonly catalogoSignal = signal<Pokemon[]>(
    POKEMONS_DE_PRUEBA.map((p) => ({ ...p, tipos: [...p.tipos] }))
  );

  readonly catalogo = this.catalogoSignal.asReadonly();
  readonly catalogoActivo = computed(() => this.catalogoSignal().filter((p) => p.activo));

  /** Sustituir la implementación por HttpClient al integrar la API propia. */
  obtenerPokemons(simularError = false): Observable<Pokemon[]> {
    return timer(250).pipe(
      map(() => {
        if (simularError) throw new Error('Error de conexión simulado.');
        return this.catalogoActivo().map((pokemon) => ({ ...pokemon, tipos: [...pokemon.tipos] }));
      })
    );
  }

  obtenerPorId(id: number): Pokemon | undefined {
    const encontrado = this.catalogoSignal().find((p) => p.id === id);
    return encontrado ? { ...encontrado, tipos: [...encontrado.tipos] } : undefined;
  }

  descontarStock(items: { pokemonId: number; cantidad: number }[]): void {
    this.catalogoSignal.update((lista) =>
      lista.map((pokemon) => {
        const item = items.find((i) => i.pokemonId === pokemon.id);
        if (!item) return pokemon;
        return { ...pokemon, stock: Math.max(0, pokemon.stock - item.cantidad) };
      })
    );
  }

  agregarPokemon(nuevo: Omit<Pokemon, 'id'> & { id?: number }): { ok: boolean; error?: string; pokemon?: Pokemon } {
    const id = nuevo.id ?? Math.max(0, ...this.catalogoSignal().map((p) => p.id)) + 1;
    if (this.catalogoSignal().some((p) => p.id === id)) {
      return { ok: false, error: `Ya existe un Pokémon con el número #${id}.` };
    }
    const creado: Pokemon = { ...nuevo, id, tipos: [...nuevo.tipos] };
    this.catalogoSignal.update((lista) => [...lista, creado]);
    return { ok: true, pokemon: creado };
  }

  actualizarPokemon(id: number, cambios: Partial<Omit<Pokemon, 'id'>>): void {
    this.catalogoSignal.update((lista) =>
      lista.map((p) =>
        p.id === id
          ? { ...p, ...cambios, tipos: cambios.tipos ? [...cambios.tipos] : [...p.tipos] }
          : p
      )
    );
  }

  ajustarStock(id: number, delta: number): void {
    this.catalogoSignal.update((lista) =>
      lista.map((p) => (p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p))
    );
  }

  cambiarEstado(id: number, activo: boolean): void {
    this.catalogoSignal.update((lista) =>
      lista.map((p) => (p.id === id ? { ...p, activo } : p))
    );
  }
}
