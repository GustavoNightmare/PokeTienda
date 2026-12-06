import { HttpErrorResponse } from '@angular/common/http';

/** Misma URL en desarrollo (proxy de ng serve) y en Docker (proxy de nginx). */
export const API_URL = '/api';

/** Clave de localStorage donde se guarda el token de sesión. */
export const CLAVE_TOKEN = 'poketienda.token';

export interface Resultado {
  ok: boolean;
  error?: string;
}

/** Traduce cualquier error HTTP a un mensaje para mostrar en pantalla. */
export function mensajeDeError(error: unknown, porDefecto = 'Ocurrió un error inesperado.'): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
    }
    const detalle = (error.error as { detail?: unknown } | null)?.detail;
    if (typeof detalle === 'string' && detalle) return detalle;
    if (error.status >= 500) return 'El servidor tuvo un problema. Intenta de nuevo en unos segundos.';
  }
  return porDefecto;
}

/** UUID para la clave de idempotencia de una compra. */
export function nuevaClave(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  // Respaldo para contextos no seguros (http con IP de red).
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
