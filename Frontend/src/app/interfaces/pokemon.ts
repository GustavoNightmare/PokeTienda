/** Nombre de una categoría del catálogo (tipo Pokémon). Las categorías viven en la base de datos. */
export type TipoPokemon = string;

/** Contrato del catálogo (GET /api/pokemons). Precio en créditos virtuales enteros, no en dinero real. */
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
  /** Sprites animados (GIF) y grito; null si el Pokémon no tiene. Se guardan en la base de datos. */
  spriteFrente?: string | null;
  spriteEspalda?: string | null;
  spriteShiny?: string | null;
  grito?: string | null;
  /** Color de cada tipo (mismo orden que `tipos`), definido por el administrador en Categorías. */
  colores?: string[];
}

/** Datos que el administrador envía al crear (con id) o editar (sin id) un Pokémon. */
export interface PokemonEntrada {
  id?: number;
  nombre: string;
  tipos: TipoPokemon[];
  precio: number;
  stock: number;
  imagen: string;
  descripcion: string;
  ilustracion?: string;
  spriteFrente?: string | null;
  spriteEspalda?: string | null;
  spriteShiny?: string | null;
  grito?: string | null;
}
