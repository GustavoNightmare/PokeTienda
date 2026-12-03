import { TestBed } from '@angular/core/testing';
import { TraerPokemons } from './traer-pokemons';
import { firstValueFrom } from 'rxjs';
import { afterEach, vi } from 'vitest';

describe('TraerPokemons', () => {
  let service: TraerPokemons;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    service = TestBed.inject(TraerPokemons);
  });

  afterEach(() => vi.useRealTimers());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('devuelve un catálogo de prueba con existencias y un Pokémon agotado', async () => {
    const consulta = firstValueFrom(service.obtenerPokemons());
    await vi.advanceTimersByTimeAsync(400);
    const resultado = await consulta;
    expect(resultado).toHaveLength(16);
    expect(new Set(resultado.map((pokemon) => pokemon.id)).size).toBe(16);
    expect(resultado.some((pokemon) => pokemon.stock === 0)).toBe(true);
    expect(resultado.every((pokemon) => Number.isInteger(pokemon.precio) && pokemon.precio > 0)).toBe(true);
  });

  it('no comparte objetos mutables entre consultas', async () => {
    const primera = firstValueFrom(service.obtenerPokemons());
    await vi.advanceTimersByTimeAsync(400);
    const datos = await primera;
    datos[0].stock = -100;
    datos[0].tipos.push('Agua');
    const segunda = firstValueFrom(service.obtenerPokemons());
    await vi.advanceTimersByTimeAsync(400);
    const copia = await segunda;
    expect(copia[0].stock).toBe(12);
    expect(copia[0].tipos).toEqual(['Eléctrico']);
  });

  it('permite simular un error para demostrar la recuperación de la interfaz', async () => {
    const consulta = firstValueFrom(service.obtenerPokemons(true));
    const comprobacion = expect(consulta).rejects.toThrow('Error de conexión simulado.');
    await vi.advanceTimersByTimeAsync(400);
    await comprobacion;
  });
});
