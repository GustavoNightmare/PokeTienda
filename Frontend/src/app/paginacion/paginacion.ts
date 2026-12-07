import { Component, computed, input, output } from '@angular/core';

/**
 * Calcula qué números de página mostrar: una ventana de `tamano` páginas que se desplaza con la
 * actual (p. ej. de 25 páginas, estando en la 4 muestra 3 4 5 6). Nunca se sale de 1..total.
 */
export function ventanaPaginas(actual: number, total: number, tamano = 4): number[] {
  if (total <= 0) return [];
  const cantidad = Math.min(tamano, total);
  // La actual queda en la segunda posición para ver también la anterior (1 2 3 4 → 3 4 5 6).
  let inicio = Math.max(1, actual - 1);
  inicio = Math.min(inicio, total - cantidad + 1);
  return Array.from({ length: cantidad }, (_, i) => inicio + i);
}

/** Paginación compacta: « Primera · ‹ Anterior · 3 4 5 6 · Siguiente › · Última » + "Página X de Y". */
@Component({
  selector: 'app-paginacion',
  templateUrl: './paginacion.html',
  styleUrl: './paginacion.css',
})
export class Paginacion {
  readonly pagina = input.required<number>();
  readonly total = input.required<number>();
  /** Cuántos números se muestran a la vez. */
  readonly ventana = input(4);
  readonly etiqueta = input('Paginación');
  /** Solo símbolos (« ‹ › ») para columnas angostas como el panel de administración. */
  readonly compacto = input(false);
  readonly cambiar = output<number>();

  protected readonly numeros = computed(() => ventanaPaginas(this.pagina(), this.total(), this.ventana()));

  ir(pagina: number): void {
    if (pagina < 1 || pagina > this.total() || pagina === this.pagina()) return;
    this.cambiar.emit(pagina);
  }
}
