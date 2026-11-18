import { Service } from '@angular/core';
import { map, Observable, timer } from 'rxjs';
import { Pokemon } from '../interfaces/pokemon';

// Datos académicos de demostración: no representan precios ni inventario reales.
const POKEMONS_DE_PRUEBA: readonly Pokemon[] = [
  { id: 25, nombre: 'Pikachu', tipos: ['Eléctrico'], precio: 350, stock: 12,
    ilustracion: 'pikachu', imagen: '/images/pokemon/25.png', descripcion: 'Un compañero eléctrico lleno de energía.' },
  { id: 1, nombre: 'Bulbasaur', tipos: ['Planta', 'Veneno'], precio: 300, stock: 8,
    ilustracion: 'bulbasaur', imagen: '/images/pokemon/1.png', descripcion: 'Lleva una semilla que crece junto a él.' },
  { id: 4, nombre: 'Charmander', tipos: ['Fuego'], precio: 320, stock: 5,
    ilustracion: 'charmander', imagen: '/images/pokemon/4.png', descripcion: 'La llama de su cola refleja su vitalidad.' },
  { id: 7, nombre: 'Squirtle', tipos: ['Agua'], precio: 300, stock: 9,
    ilustracion: 'squirtle', imagen: '/images/pokemon/7.png', descripcion: 'Pequeño, curioso y protegido por su caparazón.' },
  { id: 94, nombre: 'Gengar', tipos: ['Fantasma', 'Veneno'], precio: 650, stock: 0,
    ilustracion: 'gengar', imagen: '/images/pokemon/94.png', descripcion: 'Un Pokémon travieso que se esconde entre las sombras.' },
  { id: 133, nombre: 'Eevee', tipos: ['Normal'], precio: 400, stock: 6,
    ilustracion: 'eevee', imagen: '/images/pokemon/133.png', descripcion: 'Un compañero de grandes posibilidades.' },
];

@Service()
export class TraerPokemons {
  /** Sustituir la implementación por HttpClient al integrar la API propia. */
  obtenerPokemons(simularError = false): Observable<Pokemon[]> {
    return timer(400).pipe(map(() => {
      if (simularError) throw new Error('Error de conexión simulado.');
      // Cada consulta devuelve objetos independientes, como una respuesta HTTP.
      return POKEMONS_DE_PRUEBA.map((pokemon) => ({ ...pokemon, tipos: [...pokemon.tipos] }));
    }));
  }
}
