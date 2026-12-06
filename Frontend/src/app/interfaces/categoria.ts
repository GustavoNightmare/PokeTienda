/** Categoría del catálogo (GET /api/categorias). */
export interface Categoria {
  id: number;
  nombre: string;
  /** Color hexadecimal del tipo (#RRGGBB). */
  color: string;
  /** Pokémon activos que pertenecen a la categoría. */
  cantidadPokemons: number;
}
