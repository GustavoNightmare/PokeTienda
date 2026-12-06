import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Categoria } from '../interfaces/categoria';
import { API_URL, mensajeDeError, Resultado } from './api';

/** Categorías del catálogo (tipos Pokémon): /api/categorias. */
@Service()
export class TraerCategorias {
  private readonly http = inject(HttpClient);
  private readonly categoriasSignal = signal<Categoria[]>([]);

  readonly categorias = this.categoriasSignal.asReadonly();
  readonly nombres = computed(() => this.categoriasSignal().map((c) => c.nombre));
  /** Solo las categorías con algún Pokémon activo: son las que tiene sentido ofrecer como filtro. */
  readonly conPokemons = computed(() => this.categoriasSignal().filter((c) => c.cantidadPokemons > 0).map((c) => c.nombre));

  async cargar(): Promise<Resultado> {
    try {
      this.categoriasSignal.set(await firstValueFrom(this.http.get<Categoria[]>(`${API_URL}/categorias`)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudieron cargar las categorías.') };
    }
  }

  /** Color de un tipo por su nombre (para pintar insignias de Pokémon sin `colores`). */
  colorDe(nombre: string): string | undefined {
    return this.categoriasSignal().find((c) => c.nombre.toLowerCase() === nombre.toLowerCase())?.color;
  }

  async crear(nombre: string, color?: string): Promise<Resultado> {
    try {
      const creada = await firstValueFrom(this.http.post<Categoria>(`${API_URL}/categorias`, { nombre: nombre.trim(), color }));
      this.categoriasSignal.update((lista) => [...lista, creada]);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo crear la categoría.') };
    }
  }

  async actualizar(id: number, nombre: string, color?: string): Promise<Resultado> {
    try {
      const editada = await firstValueFrom(this.http.put<Categoria>(`${API_URL}/categorias/${id}`, { nombre: nombre.trim(), color }));
      this.categoriasSignal.update((lista) => lista.map((c) => (c.id === id ? editada : c)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo renombrar la categoría.') };
    }
  }

  async eliminar(id: number): Promise<Resultado> {
    try {
      await firstValueFrom(this.http.delete<void>(`${API_URL}/categorias/${id}`));
      this.categoriasSignal.update((lista) => lista.filter((c) => c.id !== id));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo eliminar la categoría.') };
    }
  }
}
