import { DecimalPipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ReporteVentas } from '../interfaces/reporte';
import { API_URL, mensajeDeError } from '../servicios/api';

const ANCHO = 720;
const ALTO = 240;
const MARGEN = { izq: 54, der: 12, arriba: 14, abajo: 30 };
const CIRCUNFERENCIA = 2 * Math.PI * 52;

/** Reporte de ventas del administrador con gráficas SVG (sin librerías externas). */
@Component({
  selector: 'app-reporte-ventas',
  imports: [DecimalPipe],
  templateUrl: './reporte-ventas.html',
  styleUrl: './reporte-ventas.css',
})
export class ReporteVentasComponente {
  private readonly http = inject(HttpClient);

  readonly rangos = [7, 30, 90];
  readonly dias = signal(30);
  readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  readonly error = signal('');
  readonly reporte = signal<ReporteVentas | null>(null);
  readonly seleccion = signal<number | null>(null);

  readonly ancho = ANCHO;
  readonly alto = ALTO;
  readonly margen = MARGEN;

  /** Máximo "redondo" del eje Y para que las líneas guía tengan valores legibles. */
  readonly maximoY = computed(() => {
    const max = Math.max(1, ...(this.reporte()?.porDia ?? []).map((d) => d.ingresos));
    const paso = 10 ** Math.floor(Math.log10(max));
    return Math.ceil(max / paso) * paso;
  });

  readonly guias = computed(() => [0, 0.25, 0.5, 0.75, 1].map((f) => ({
    valor: Math.round(this.maximoY() * f),
    y: MARGEN.arriba + (ALTO - MARGEN.arriba - MARGEN.abajo) * (1 - f),
  })));

  readonly barras = computed(() => {
    const dias = this.reporte()?.porDia ?? [];
    const util = ANCHO - MARGEN.izq - MARGEN.der;
    const paso = util / Math.max(1, dias.length);
    const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo;
    const cadaEtiqueta = Math.ceil(dias.length / 10);
    return dias.map((d, i) => {
      const alto = (d.ingresos / this.maximoY()) * altoUtil;
      return {
        ...d, i,
        x: MARGEN.izq + i * paso + paso * 0.15,
        ancho: Math.max(2, paso * 0.7),
        y: MARGEN.arriba + altoUtil - alto,
        alto: Math.max(d.ingresos ? 2 : 0, alto),
        etiqueta: i % cadaEtiqueta === 0 || i === dias.length - 1 ? this.fechaCorta(d.fecha) : '',
        centro: MARGEN.izq + i * paso + paso / 2,
      };
    });
  });

  readonly barraSeleccionada = computed(() => {
    const i = this.seleccion();
    return i === null ? null : this.barras()[i] ?? null;
  });

  readonly maxTop = computed(() => Math.max(1, ...(this.reporte()?.topPokemons ?? []).map((p) => p.unidades)));

  /** Segmentos de la dona por tipo (stroke-dasharray sobre un círculo). */
  readonly dona = computed(() => {
    const tipos = this.reporte()?.porTipo ?? [];
    const total = tipos.reduce((s, t) => s + t.ingresos, 0) || 1;
    let acumulado = 0;
    return tipos.map((t) => {
      const fraccion = t.ingresos / total;
      const segmento = { ...t, porcentaje: Math.round(fraccion * 1000) / 10, largo: fraccion * CIRCUNFERENCIA, desfase: -acumulado * CIRCUNFERENCIA };
      acumulado += fraccion;
      return segmento;
    });
  });
  readonly circunferencia = CIRCUNFERENCIA;

  readonly totalEstados = computed(() => (this.reporte()?.porEstado ?? []).reduce((s, e) => s + e.pedidos, 0) || 1);

  constructor() {
    this.cargar();
  }

  async cargar(dias = this.dias()): Promise<void> {
    this.dias.set(dias);
    this.estado.set('cargando');
    this.seleccion.set(null);
    try {
      const params = new HttpParams().set('dias', dias);
      this.reporte.set(await firstValueFrom(this.http.get<ReporteVentas>(`${API_URL}/reportes/ventas`, { params })));
      this.estado.set('listo');
    } catch (error) {
      this.error.set(mensajeDeError(error, 'No se pudo cargar el reporte.'));
      this.estado.set('error');
    }
  }

  moverSeleccion(evento: KeyboardEvent): void {
    const total = this.barras().length;
    if (!total) return;
    const actual = this.seleccion() ?? total - 1;
    if (evento.key === 'ArrowLeft') this.seleccion.set(Math.max(0, actual - 1));
    else if (evento.key === 'ArrowRight') this.seleccion.set(Math.min(total - 1, actual + 1));
    else return;
    evento.preventDefault();
  }

  fechaCorta(fecha: string): string {
    const [, mes, dia] = fecha.split('-');
    return `${Number(dia)}/${Number(mes)}`;
  }

  colorEstado(estado: string): string {
    return { Confirmado: '#e4d79d', 'En preparación': '#8fb3d9', Entregado: '#7AC74C' }[estado] ?? '#ccc';
  }
}
