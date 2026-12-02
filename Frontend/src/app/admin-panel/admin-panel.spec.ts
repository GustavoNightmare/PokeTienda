import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AdminPanel } from './admin-panel';
import { TraerPokemons } from '../servicios/traer-pokemons';
import { ValidarUsuario } from '../servicios/validar-usuario';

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
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AdminPanel], providers: [provideRouter([])] }).compileComponents();
    TestBed.inject(ValidarUsuario).iniciarSesion('admin', 'admin123');
    catalogo = TestBed.inject(TraerPokemons);
    fixture = TestBed.createComponent(AdminPanel);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('lista todos los Pokémon del catálogo', () => {
    expect(html.querySelectorAll('.admin-item').length).toBe(catalogo.catalogo().length);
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
});
