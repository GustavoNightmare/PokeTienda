import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AdminPanel } from './admin-panel';
import { TraerPokemons } from '../servicios/traer-pokemons';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { esperarRespuestas, proveerServidorFalso } from '../../testing/servidor-falso';

describe('AdminPanel', () => {
  let fixture: ComponentFixture<AdminPanel>;
  let catalogo: TraerPokemons;
  let html: HTMLElement;

  const escribir = (selector: string, valor: string) => {
    const input = html.querySelector<HTMLInputElement>(selector)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  };
  const enviar = async () => {
    html.querySelector<HTMLFormElement>('form.admin-form')!.dispatchEvent(new Event('submit'));
    await esperarRespuestas();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AdminPanel], providers: [provideRouter([]), proveerServidorFalso()] }).compileComponents();
    await TestBed.inject(ValidarUsuario).iniciarSesion('admin', 'admin123');
    catalogo = TestBed.inject(TraerPokemons);
    fixture = TestBed.createComponent(AdminPanel);
    html = fixture.nativeElement;
    await esperarRespuestas();
    await fixture.whenStable();
  });

  it('pagina el catálogo de nueve en nueve y permite volver', async () => {
    expect(html.querySelectorAll('.admin-item').length).toBe(9);
    const boton = (c: string) => html.querySelector<HTMLButtonElement>(`.catalog-pagination .${c}`)!;
    expect(boton('anterior').disabled).toBe(true);
    boton('siguiente').click();
    await fixture.whenStable();
    expect(html.querySelectorAll('.admin-item').length).toBe(catalogo.catalogo().length - 9);
    expect(html.querySelector('.catalog-pagination')?.textContent).toContain('Página 2 de 2');
    expect(boton('siguiente').disabled).toBe(true);
    boton('anterior').click();
    await fixture.whenStable();
    expect(html.querySelectorAll('.admin-item').length).toBe(9);
  });

  it('busca por nombre sin distinguir mayúsculas y reinicia la página', async () => {
    html.querySelector<HTMLButtonElement>('.catalog-pagination .siguiente')!.click();
    await fixture.whenStable();
    escribir('#adm-busqueda', '  PIKAchu  ');
    await fixture.whenStable();
    expect(html.querySelectorAll('.admin-item').length).toBe(1);
    expect(html.querySelector('.admin-item')?.textContent).toContain('Pikachu');
    expect(html.querySelector('.catalog-pagination nav')).toBeNull(); // una sola página: sin controles
  });

  it('encuentra por número incluso los Pokémon deshabilitados', async () => {
    await catalogo.cambiarEstado(25, false);
    escribir('#adm-busqueda', '#0025');
    await fixture.whenStable();
    expect(html.querySelectorAll('.admin-item').length).toBe(1);
    expect(html.querySelector('.admin-item')?.textContent).toContain('Deshabilitado');
  });

  it('permite limpiar una búsqueda sin resultados', async () => {
    escribir('#adm-busqueda', 'no-existe');
    await fixture.whenStable();
    expect(html.querySelectorAll('.admin-item').length).toBe(0);
    expect(html.querySelector('.catalog-pagination nav')).toBeNull();
    html.querySelector<HTMLButtonElement>('.catalog-empty button')!.click();
    await fixture.whenStable();
    expect(html.querySelectorAll('.admin-item').length).toBe(9);
  });

  it('agrega un Pokémon nuevo con datos válidos', async () => {
    escribir('#adm-id', '150');
    escribir('#adm-nombre', 'Mewtwo');
    escribir('#adm-desc', 'Creado en un laboratorio.');
    await enviar();
    expect(catalogo.obtenerPorId(150)?.nombre).toBe('Mewtwo');
  });

  it('rechaza precios con decimales', async () => {
    escribir('#adm-id', '151');
    escribir('#adm-nombre', 'Mew');
    escribir('#adm-desc', 'Muy escurridizo.');
    escribir('#adm-precio', '300.5');
    await enviar();
    expect(catalogo.obtenerPorId(151)).toBeUndefined();
    expect(html.textContent).toContain('Entero mayor o igual a 1.');
  });

  it('al editar muestra "Stock disponible" en vez de "Stock inicial"', async () => {
    expect(html.querySelector('label[for="adm-stock"]')?.textContent).toContain('Stock inicial');
    html.querySelector<HTMLButtonElement>('.item-btns button')!.click();
    await fixture.whenStable();
    expect(html.querySelector('label[for="adm-stock"]')?.textContent).toContain('Stock disponible');
  });

  it('el botón de arte oficial arma la URL de PokeAPI con el número', async () => {
    escribir('#adm-id', '150');
    [...html.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes('Arte oficial'))!.click();
    await fixture.whenStable();
    expect(html.querySelector<HTMLInputElement>('#adm-imagen')!.value).toMatch(/official-artwork\/150\.png$/);
  });

  it('muestra el error del servidor si el número de Pokédex ya existe', async () => {
    escribir('#adm-id', '25');
    escribir('#adm-nombre', 'Otro Pikachu');
    escribir('#adm-desc', 'Número repetido.');
    await enviar();
    expect(html.querySelector('.admin-banner')?.textContent).toContain('Ya existe un Pokémon con el número #25.');
  });

  it('lista usuarios y abona créditos de prueba desde el servidor', async () => {
    [...html.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((b) => b.textContent?.includes('Usuarios'))!.click();
    await fixture.whenStable();
    const ash = [...html.querySelectorAll('.admin-item')].find((i) => i.textContent?.includes('@ash'))!;
    ash.querySelector<HTMLButtonElement>('button')!.click();
    await esperarRespuestas();
    await fixture.whenStable();
    expect(ash.textContent).toContain('2,000 créditos');
  });

  it('sube un sprite al servidor y lo guarda en el Pokémon', async () => {
    const input = html.querySelector<HTMLInputElement>('.media-field input[type="file"]')!;
    const archivo = new File([new Uint8Array([71, 73, 70, 56])], 'mewtwo.gif', { type: 'image/gif' });
    Object.defineProperty(input, 'files', { value: [archivo] });
    input.dispatchEvent(new Event('change'));
    await esperarRespuestas();
    await fixture.whenStable();
    expect(html.querySelector<HTMLInputElement>('#adm-spriteFrente')!.value).toBe('/api/media/falso.gif');
    expect(html.querySelector('.admin-banner')?.textContent).toContain('Archivo subido');
  });

  it('rellena sprites y grito de PokeAPI según el número', async () => {
    escribir('#adm-id', '150');
    [...html.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes('Sprites y grito de PokeAPI'))!.click();
    await fixture.whenStable();
    expect(html.querySelector<HTMLInputElement>('#adm-spriteFrente')!.value).toMatch(/showdown\/150\.gif$/);
    expect(html.querySelector<HTMLInputElement>('#adm-grito')!.value).toMatch(/latest\/150\.ogg$/);
  });
});
