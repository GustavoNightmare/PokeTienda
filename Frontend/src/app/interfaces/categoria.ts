/** Categoría del catálogo (GET /api/categorias). */
export interface Categoria {
  id: number;
  nombre: string;
  /** Pokémon activos que pertenecen a la categoría. */
  cantidadPokemons: number;
}
