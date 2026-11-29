export type RolUsuario = 'cliente' | 'admin';

export interface Usuarios {
  id: number;
  usuario: string;
  nombre: string;
  edad: number;
  correo: string;
  rol: RolUsuario;
  creditos: number;
}

export interface PokemonAdquirido {
  pokemonId: number;
  cantidad: number;
  ultimaCompra: string;
}
