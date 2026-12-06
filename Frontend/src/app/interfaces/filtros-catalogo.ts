import { TipoPokemon } from "./pokemon";
export interface FiltrosCatalogo {
    tipos: TipoPokemon[];   
    minimo: number;
    maximo: number;
    soloDisponibles: boolean;
    /** Solo los marcados con corazón (requiere sesión). */
    soloFavoritos: boolean;
}
