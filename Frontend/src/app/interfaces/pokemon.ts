export type TipoPokemon = 'Planta' | 'Veneno' | 'Fuego' | 'Agua' | 'Eléctrico' | 'Fantasma' | 'Normal';

/** Contrato del catálogo. Precio en créditos virtuales enteros, no en dinero real. */
export interface Pokemon {
  id: number;
  nombre: string;
  tipos: TipoPokemon[];
  precio: number;
  stock: number;
  ilustracion: string;
  imagen: string;
  descripcion: string;
  activo: boolean;
}
