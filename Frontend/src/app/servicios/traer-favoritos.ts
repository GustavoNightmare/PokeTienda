import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Pokemon } from '../interfaces/pokemon';
import { API_URL, mensajeDeError, Resultado } from './api';
import { ValidarUsuario } from './validar-usuario';

/** Favoritos del usuario (/api/favoritos). Se cargan al iniciar sesión y se vacían al cerrarla. */
@Service()
export class TraerFavoritos {
  private readonly http = inject(HttpClient);
  private readonly usuarios = inject(ValidarUsuario);
  private readonly idsSignal = signal<ReadonlySet<number>>(new Set());

  readonly ids = this.idsSignal.asReadonly();
  readonly cantidad = computed(() => this.idsSignal().size);

  constructor() {
    effect(() => {
      const id = this.usuarios.usuarioActual()?.id;
      untracked(() => (id ? void this.cargar() : this.idsSignal.set(new Set())));
    });
  }

  esFavorito(pokemonId: number): boolean {
    return this.idsSignal().has(pokemonId);
  }

  async cargar(): Promise<Resultado> {
    try {
      const lista = await firstValueFrom(this.http.get<Pokemon[]>(`${API_URL}/favoritos`));
      this.idsSignal.set(new Set(lista.map((p) => p.id)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudieron cargar tus favoritos.') };
    }
  }

  /** Marca o desmarca al instante (optimista) y revierte si el servidor responde con error. */
  async alternar(pokemonId: number): Promise<Resultado & { favorito?: boolean }> {
    const era = this.esFavorito(pokemonId);
    this.cambiarLocal(pokemonId, !era);
    try {
      const url = `${API_URL}/favoritos/${pokemonId}`;
      await firstValueFrom(era ? this.http.delete<void>(url) : this.http.put<void>(url, null));
      return { ok: true, favorito: !era };
    } catch (error) {
      this.cambiarLocal(pokemonId, era);
      return { ok: false, error: mensajeDeError(error, 'No se pudo actualizar tus favoritos.') };
    }
  }

  private cambiarLocal(pokemonId: number, favorito: boolean): void {
    this.idsSignal.update((actual) => {
      const siguiente = new Set(actual);
      if (favorito) siguiente.add(pokemonId);
      else siguiente.delete(pokemonId);
      return siguiente;
    });
  }
}
