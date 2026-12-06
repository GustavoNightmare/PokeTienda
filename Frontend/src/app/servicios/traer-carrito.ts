import { computed, effect, Service, signal } from '@angular/core';
import { ItemCarrito } from '../interfaces/carrito';
import { Pokemon } from '../interfaces/pokemon';

const CLAVE_CARRITO = 'poketienda.carrito';

function leerCarritoGuardado(): ItemCarrito[] {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_CARRITO) ?? '[]');
    return Array.isArray(guardado) ? guardado.filter((i) => i?.pokemon?.id && Number.isInteger(i.cantidad)) : [];
  } catch {
    return [];
  }
}

/**
 * Carrito del navegador (la persistencia en el servidor es opcional en el enunciado).
 * Se guarda en localStorage para no perderlo al recargar; precio y stock se
 * actualizan con el catálogo del servidor y la compra se valida siempre en el backend.
 */
@Service()
export class TraerCarrito {
  private readonly itemsSignal = signal<ItemCarrito[]>(leerCarritoGuardado());

  constructor() {
    effect(() => localStorage.setItem(CLAVE_CARRITO, JSON.stringify(this.itemsSignal())));
  }

  readonly items = this.itemsSignal.asReadonly();
  readonly totalUnidades = computed(() =>
    this.itemsSignal().reduce((acc, item) => acc + item.cantidad, 0)
  );
  readonly totalCreditos = computed(() =>
    this.itemsSignal().reduce((acc, item) => acc + item.pokemon.precio * item.cantidad, 0)
  );

  cantidadDe(pokemonId: number): number {
    return this.itemsSignal().find((i) => i.pokemon.id === pokemonId)?.cantidad ?? 0;
  }

  agregar(pokemon: Pokemon, cantidad = 1): { ok: boolean; mensaje: string } {
    if (pokemon.stock <= 0) {
      return { ok: false, mensaje: `${pokemon.nombre} está agotado.` };
    }
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      return { ok: false, mensaje: 'La cantidad debe ser un entero positivo.' };
    }

    const existente = this.itemsSignal().find((i) => i.pokemon.id === pokemon.id);
    const nuevaCantidad = (existente?.cantidad ?? 0) + cantidad;

    if (nuevaCantidad > pokemon.stock) {
      return {
        ok: false,
        mensaje: `Solo hay ${pokemon.stock} unidades disponibles de ${pokemon.nombre}.`,
      };
    }

    if (existente) {
      this.itemsSignal.update((lista) =>
        lista.map((i) =>
          i.pokemon.id === pokemon.id ? { pokemon: { ...pokemon }, cantidad: nuevaCantidad } : i
        )
      );
    } else {
      this.itemsSignal.update((lista) => [...lista, { pokemon: { ...pokemon }, cantidad }]);
    }

    return { ok: true, mensaje: `Se agregó ${pokemon.nombre} al carrito.` };
  }

  actualizarCantidad(pokemonId: number, nuevaCantidad: number): { ok: boolean; mensaje?: string } {
    if (nuevaCantidad <= 0) {
      this.quitar(pokemonId);
      return { ok: true };
    }

    const item = this.itemsSignal().find((i) => i.pokemon.id === pokemonId);
    if (!item) return { ok: false, mensaje: 'Producto no encontrado en el carrito.' };

    if (nuevaCantidad > item.pokemon.stock) {
      return {
        ok: false,
        mensaje: `Stock máximo alcanzado (${item.pokemon.stock} unidades).`,
      };
    }

    this.itemsSignal.update((lista) =>
      lista.map((i) => (i.pokemon.id === pokemonId ? { ...i, cantidad: nuevaCantidad } : i))
    );
    return { ok: true };
  }

  quitar(pokemonId: number): void {
    this.itemsSignal.update((lista) => lista.filter((i) => i.pokemon.id !== pokemonId));
  }

  vaciar(): void {
    this.itemsSignal.set([]);
  }

  sincronizarConCatalogo(catalogo: Pokemon[]): void {
    this.itemsSignal.update((lista) =>
      lista
        .map((item) => {
          const actual = catalogo.find((p) => p.id === item.pokemon.id);
          if (!actual || actual.stock <= 0) return null;
          return {
            pokemon: { ...actual },
            cantidad: Math.min(item.cantidad, actual.stock),
          };
        })
        .filter((item): item is ItemCarrito => item !== null)
    );
  }
}
