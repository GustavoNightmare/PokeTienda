import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Paginacion, ventanaPaginas } from './paginacion';

describe('ventanaPaginas', () => {
  it.each([
    [1, 25, [1, 2, 3, 4]],
    [2, 25, [1, 2, 3, 4]],
    [4, 25, [3, 4, 5, 6]],
    [13, 25, [12, 13, 14, 15]],
    [24, 25, [22, 23, 24, 25]],
    [25, 25, [22, 23, 24, 25]],
    [2, 3, [1, 2, 3]],
    [1, 1, [1]],
    [1, 0, []],
  ])('página %i de %i → %j', (actual, total, esperado) => {
    expect(ventanaPaginas(actual, total)).toEqual(esperado);
  });
});

describe('Paginacion', () => {
  let fixture: ComponentFixture<Paginacion>;
  let emitidas: number[];
  const html = () => fixture.nativeElement as HTMLElement;
  const boton = (sel: string) => html().querySelector<HTMLButtonElement>(sel)!;

  async function crear(pagina: number, total: number) {
    fixture.componentRef.setInput('pagina', pagina);
    fixture.componentRef.setInput('total', total);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Paginacion] }).compileComponents();
    fixture = TestBed.createComponent(Paginacion);
    emitidas = [];
    fixture.componentInstance.cambiar.subscribe((p) => emitidas.push(p));
  });

  it('con muchas páginas solo muestra 4 números y los extremos', async () => {
    await crear(4, 25);
    const numeros = [...html().querySelectorAll('.numero')].map((b) => b.textContent?.trim());
    expect(numeros).toEqual(['3', '4', '5', '6']);
    expect(html().querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('4');
    expect(html().querySelector('.estado')?.textContent).toBe('Página 4 de 25');
  });

  it('primera, anterior, siguiente y última emiten la página correcta', async () => {
    await crear(4, 25);
    boton('.primera').click();
    boton('.anterior').click();
    boton('.siguiente').click();
    boton('.ultima').click();
    expect(emitidas).toEqual([1, 3, 5, 25]);
  });

  it('deshabilita los botones en los extremos y no emite la página actual', async () => {
    await crear(1, 25);
    expect(boton('.primera').disabled).toBe(true);
    expect(boton('.anterior').disabled).toBe(true);
    boton('[aria-current="page"]').click();
    expect(emitidas).toEqual([]);
    await crear(25, 25);
    expect(boton('.siguiente').disabled).toBe(true);
    expect(boton('.ultima').disabled).toBe(true);
  });

  it('no se muestra con una sola página', async () => {
    await crear(1, 1);
    expect(html().querySelector('nav')).toBeNull();
  });
});
