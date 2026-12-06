import { Component, computed, input } from '@angular/core';
import { COLOR_NEUTRO, colorTexto } from '../servicios/multimedia';

/** Insignias con el color de cada tipo (Fuego naranja, Agua azul…), leído de la base de datos. */
@Component({
  selector: 'app-insignias-tipo',
  template: `
    @for (t of insignias(); track t.nombre) {
      <span class="tipo" [style.background]="t.fondo" [style.color]="t.texto">{{ t.nombre }}</span>
    }
  `,
  styles: `
    :host { display: inline-flex; flex-wrap: wrap; gap: 4px; }
    .tipo { font-size: .75rem; font-weight: 800; padding: 3px 8px; border-radius: 3px; white-space: nowrap; letter-spacing: .01em; }
    :host(.grande) .tipo { font-size: .8125rem; padding: 4px 10px; }
  `,
})
export class InsigniasTipo {
  readonly tipos = input.required<string[]>();
  readonly colores = input<string[] | undefined>([]);

  protected readonly insignias = computed(() => this.tipos().map((nombre, i) => {
    const fondo = this.colores()?.[i] ?? COLOR_NEUTRO;
    return { nombre, fondo, texto: colorTexto(fondo) };
  }));
}
