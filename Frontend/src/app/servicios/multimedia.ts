/**
 * Sprites animados y gritos guardados en public/ (los descarga Backend/scripts/descargar_multimedia.py).
 * Solo existen para los 102 Pokémon de la semilla; los creados por el administrador usan su imagen.
 */
export type VarianteSprite = 'frente' | 'espalda' | 'shiny';

const IDS_SEMILLA: ReadonlySet<number> = new Set([...Array.from({ length: 100 }, (_, i) => i + 1), 133, 143]);

const CARPETAS: Record<VarianteSprite, string> = {
  frente: '/images/pokemon/animados',
  espalda: '/images/pokemon/animados/espalda',
  shiny: '/images/pokemon/animados/shiny',
};

/** true si el Pokémon es de la semilla y conserva su imagen original (no la cambió el administrador). */
export function tieneMultimedia(id: number, imagen?: string): boolean {
  return IDS_SEMILLA.has(id) && (imagen === undefined || imagen === `/images/pokemon/${id}.png`);
}

export function spriteAnimado(id: number, variante: VarianteSprite = 'frente'): string {
  return `${CARPETAS[variante]}/${id}.gif`;
}

/** Sprite animado si existe; si no, la imagen normal del Pokémon. */
export function spriteOImagen(id: number, imagen: string): string {
  return tieneMultimedia(id, imagen) ? spriteAnimado(id) : imagen;
}

let audioActual: HTMLAudioElement | null = null;

/** Reproduce el grito del Pokémon (no hace nada si no tiene o si el navegador bloquea el audio). */
export function reproducirGrito(id: number, volumen = 0.35): void {
  if (!IDS_SEMILLA.has(id) || typeof Audio === 'undefined') return;
  audioActual?.pause();
  audioActual = new Audio(`/sonidos/gritos/${id}.ogg`);
  audioActual.volume = volumen;
  audioActual.play()?.catch(() => undefined);
}
