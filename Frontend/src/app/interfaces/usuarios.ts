import { Pokemon } from './pokemon';

export type RolUsuario = 'cliente' | 'admin';

/** Perfil público del usuario. La contraseña nunca viaja en este objeto. */
export interface Usuarios {
  id: number;
  usuario: string;
  nombre: string;
  edad: number;
  correo: string;
  rol: RolUsuario;
  creditos: number;
}

/** Respuesta de /api/auth/login y /api/auth/registro. */
export interface RespuestaSesion {
  token: string;
  tipo: string;
  usuario: Usuarios;
}

/** Elemento del inventario personal (GET /api/inventario). */
export interface PokemonAdquirido {
  pokemonId: number;
  cantidad: number;
  ultimaCompra: string;
  /** Si está fuera de la Pokébola paseando por la tienda (máximo 3). */
  acompanante: boolean;
  pokemon: Pokemon;
}
