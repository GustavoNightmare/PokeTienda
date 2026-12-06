import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, vi } from 'vitest';
import { proveerServidorFalso } from '../../testing/servidor-falso';
import { TraerPokemons } from './traer-pokemons';
import { ValidarUsuario } from './validar-usuario';

describe('TraerPokemons', () => {
  let service: TraerPokemons;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [proveerServidorFalso()] });
    service = TestBed.inject(TraerPokemons);
  });

  afterEach(() => vi.useRealTimers());

  it('obtiene el catálogo desde GET /api/pokemons', async () => {
    const resultado = await firstValueFrom(service.obtenerPokemons());
    expect(resultado).toHaveLength(16);
    expect(new Set(resultado.map((pokemon) => pokemon.id)).size).toBe(16);
    expect(resultado.some((pokemon) => pokemon.stock === 0)).toBe(true);
    expect(service.catalogo()).toHaveLength(16);
  });

  it('no comparte objetos mutables con el estado del servicio', async () => {
    const datos = await firstValueFrom(service.obtenerPokemons());
    datos[0].stock = -100;
    datos[0].tipos.push('Agua');
    expect(service.obtenerPorId(datos[0].id)!.stock).toBe(12);
    expect(service.obtenerPorId(datos[0].id)!.tipos).toEqual(['Eléctrico']);
  });

  it('permite simular un error para demostrar la recuperación de la interfaz', async () => {
    vi.useFakeTimers();
    const consulta = firstValueFrom(service.obtenerPokemons(true));
    const comprobacion = expect(consulta).rejects.toThrow('Error de conexión simulado.');
    await vi.advanceTimersByTimeAsync(400);
    await comprobacion;
  });

  it('muestra el mensaje del servidor cuando una operación administrativa falla', async () => {
    const sinPermiso = await service.ajustarStock(25, 1);
    expect(sinPermiso).toEqual({ ok: false, error: 'Debes iniciar sesión.' });

    await TestBed.inject(ValidarUsuario).iniciarSesion('admin', 'admin123');
    const negativo = await service.ajustarStock(94, -1);
    expect(negativo.ok).toBe(false);
    expect(negativo.error).toContain('negativo');
    const correcto = await service.ajustarStock(94, 3);
    expect(correcto.pokemon?.stock).toBe(3);
  });
});
