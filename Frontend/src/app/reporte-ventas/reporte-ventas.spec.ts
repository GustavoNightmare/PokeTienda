import { ComponentFixture, TestBed } from '@angular/core/testing';
import { esperarRespuestas, proveerServidorFalso, servidor } from '../../testing/servidor-falso';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { ReporteVentasComponente } from './reporte-ventas';

describe('ReporteVentas', () => {
  let fixture: ComponentFixture<ReporteVentasComponente>;
  let html: HTMLElement;
  const listo = async () => { await esperarRespuestas(); await fixture.whenStable(); };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ReporteVentasComponente], providers: [proveerServidorFalso()] }).compileComponents();
    await TestBed.inject(ValidarUsuario).iniciarSesion('admin', 'admin123');
    fixture = TestBed.createComponent(ReporteVentasComponente);
    html = fixture.nativeElement;
    await listo();
  });

  it('muestra los indicadores con la variación frente al periodo anterior', () => {
    const kpis = [...html.querySelectorAll('.kpi')].map((k) => k.textContent?.replace(/\s+/g, ' ').trim());
    expect(kpis[0]).toContain('1,250 créditos');
    expect(kpis[0]).toContain('▲ 25 %');
    expect(kpis[1]).toMatch(/Pedidos\s*3/);
  });

  it('dibuja una barra por día y muestra el detalle al pasar el mouse o con flechas', async () => {
    expect(html.querySelectorAll('rect.barra')).toHaveLength(30); // 30 días por defecto
    html.querySelectorAll('rect.zona')[29].dispatchEvent(new Event('mouseenter'));
    await fixture.whenStable();
    expect(html.querySelector('.tooltip')?.textContent).toContain('650 créditos');
    html.querySelector('svg.grafica')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await fixture.whenStable();
    expect(html.querySelector('.tooltip')?.textContent).toContain('2026-12-05');
  });

  it('muestra el top, la dona por tipo con sus colores y el stock crítico', () => {
    expect(html.querySelector('.top-fila')?.textContent).toContain('Pikachu');
    const segmentos = html.querySelectorAll('svg.dona circle');
    expect(segmentos).toHaveLength(2);
    expect(segmentos[0].getAttribute('stroke')).toBe('#F7D02C');
    expect(html.querySelector('.stock-lista')?.textContent).toContain('Agotado');
  });

  it('cambia de periodo y pide al servidor ese rango', async () => {
    [...html.querySelectorAll<HTMLButtonElement>('.rangos button')].find((b) => b.textContent?.includes('7 días'))!.click();
    await listo();
    expect(servidor.ultimoRangoReporte).toBe(7);
    expect(html.querySelectorAll('rect.barra')).toHaveLength(7);
  });
});
