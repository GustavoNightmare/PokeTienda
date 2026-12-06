import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { esperarRespuestas, proveerServidorFalso, servidor } from '../../testing/servidor-falso';
import { InformacionPokemons } from './informacion-pokemons';

describe('InformacionPokemons', () => {
  let fixture: ComponentFixture<InformacionPokemons>;
  let html: HTMLElement;

  async function abrir(id: number) {
    await TestBed.configureTestingModule({
      imports: [InformacionPokemons],
      providers: [
        provideRouter([]), proveerServidorFalso(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: String(id) }) } } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(InformacionPokemons);
    html = fixture.nativeElement;
    await esperarRespuestas();
    await fixture.whenStable();
  }

  const boton = (texto: string) =>
    [...html.querySelectorAll<HTMLButtonElement>('.view-switch button')].find((b) => b.textContent?.trim() === texto)!;

  it('muestra por defecto el sprite animado del Pokémon', async () => {
    await abrir(25);
    const img = html.querySelector<HTMLImageElement>('.sprite-animado')!;
    expect(img.getAttribute('src')).toBe('/images/pokemon/animados/25.gif');
    expect(boton('Animado').getAttribute('aria-pressed')).toBe('true');
  });

  it('cambia entre espalda, shiny e ilustración oficial', async () => {
    await abrir(25);
    boton('Espalda').click();
    await fixture.whenStable();
    expect(html.querySelector('.sprite-animado')!.getAttribute('src')).toBe('/images/pokemon/animados/espalda/25.gif');
    boton('Shiny').click();
    await fixture.whenStable();
    expect(html.querySelector('.sprite-animado')!.getAttribute('src')).toBe('/images/pokemon/animados/shiny/25.gif');
    expect(html.querySelector('.shiny-badge')).not.toBeNull();
    boton('Ilustración').click();
    await fixture.whenStable();
    expect(html.querySelector('.sprite-animado')).toBeNull();
    expect(html.querySelector('.pokemon-art')!.getAttribute('src')).toBe('/images/pokemon/25.png');
  });

  it('si el GIF no carga vuelve a la ilustración', async () => {
    await abrir(25);
    html.querySelector('.sprite-animado')!.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(html.querySelector('.pokemon-art')).not.toBeNull();
  });

  it('un Pokémon sin sprites guardados usa su imagen y no muestra controles de sprite', async () => {
    await abrir(4);
    Object.assign(servidor.pokemons.find((p) => p.id === 4)!, { imagen: 'https://ejemplo.com/charmander.png', spriteFrente: null, grito: null });
    fixture = TestBed.createComponent(InformacionPokemons);
    html = fixture.nativeElement;
    await esperarRespuestas();
    await fixture.whenStable();
    expect(html.querySelector('.view-switch')).toBeNull();
    expect(html.querySelector('.cry-btn')).toBeNull();
    expect(html.querySelector('.pokemon-art')!.getAttribute('src')).toBe('https://ejemplo.com/charmander.png');
  });

  it('solo ofrece las variantes que existen y pinta el fondo con el color del tipo', async () => {
    await abrir(25);
    Object.assign(servidor.pokemons.find((p) => p.id === 25)!, { spriteShiny: null });
    fixture = TestBed.createComponent(InformacionPokemons);
    html = fixture.nativeElement;
    await esperarRespuestas();
    await fixture.whenStable();
    const textos = [...html.querySelectorAll('.view-switch button')].map((b) => b.textContent?.trim());
    expect(textos).toEqual(['Animado', 'Espalda', 'Ilustración']);
    expect(html.querySelector<HTMLElement>('.detail-art')!.style.background).toContain('rgb(247, 208, 44)');
    expect(html.querySelector('app-insignias-tipo .tipo')?.textContent).toBe('Eléctrico');
  });
});
