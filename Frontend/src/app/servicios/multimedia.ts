/**
 * Sprites animados, gritos y colores por tipo. Todo viene de la base de datos (campos del Pokémon
 * y color de cada categoría), así que funciona igual para los Pokémon que crea el administrador.
 */
import { Pokemon } from '../interfaces/pokemon';

export type VarianteSprite = 'frente' | 'espalda' | 'shiny';
type ConMultimedia = Pick<Pokemon, 'imagen'> & Partial<Pick<Pokemon, 'spriteFrente' | 'spriteEspalda' | 'spriteShiny' | 'grito' | 'colores'>>;

export const COLOR_NEUTRO = '#A8A77A';

export function tieneSprite(p: ConMultimedia | null | undefined): boolean {
  return !!p?.spriteFrente;
}

export function spriteDe(p: ConMultimedia, variante: VarianteSprite = 'frente'): string | null {
  const ruta = { frente: p.spriteFrente, espalda: p.spriteEspalda, shiny: p.spriteShiny }[variante];
  return ruta || null;
}

/** Sprite animado si existe; si no, la imagen normal del Pokémon. */
export function spriteOImagen(p: ConMultimedia): string {
  return p.spriteFrente || p.imagen;
}

let audioActual: HTMLAudioElement | null = null;

/** Reproduce un grito (no hace nada si no hay o si el navegador bloquea el audio). */
export function reproducirGrito(url: string | null | undefined, volumen = 0.35): void {
  if (!url || typeof Audio === 'undefined') return;
  audioActual?.pause();
  audioActual = new Audio(url);
  audioActual.volume = volumen;
  audioActual.play()?.catch(() => undefined);
}

/** Texto oscuro o blanco según la luminosidad del color de fondo (contraste legible). */
export function colorTexto(fondo: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fondo.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const luminancia = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminancia > 0.36 ? '#1f2a17' : '#ffffff';
}

/** Fondo suave para tarjetas: degradado con los colores de los tipos mezclados con blanco. */
export function fondoTipos(colores: string[] | undefined, intensidad = 30): string {
  const [a, b] = colores?.length ? [colores[0], colores[1] ?? colores[0]] : [COLOR_NEUTRO, COLOR_NEUTRO];
  const mezcla = (c: string) => `color-mix(in srgb, ${c} ${intensidad}%, #fdfdf8)`;
  return `linear-gradient(135deg, ${mezcla(a)} 0%, ${mezcla(b)} 100%)`;
}
