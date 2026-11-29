import { Pokemon } from './pokemon';

export interface ItemCarrito {
  pokemon: Pokemon;
  cantidad: number;
}

export interface Carrito {
  items: ItemCarrito[];
  totalUnidades: number;
  totalCreditos: number;
}
