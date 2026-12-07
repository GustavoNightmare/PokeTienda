import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ListaPokemons } from './lista-pokemons';
import { afterEach, vi } from 'vitest';
import { TraerCarrito } from '../servicios/traer-carrito';
import { esperarRespuestas, proveerServidorFalso, servidor } from '../../testing/servidor-falso';
import { ValidarUsuario } from '../servicios/validar-usuario';

describe('ListaPokemons', () => {
  let component: ListaPokemons;
  let fixture: ComponentFixture<ListaPokemons>;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [ListaPokemons],
      providers: [provideRouter([]), proveerServidorFalso()],
    }).compileComponents();

    fixture = TestBed.createComponent(ListaPokemons);
    component = fixture.componentInstance;
    await vi.advanceTimersByTimeAsync(400);
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('ofrece como filtro solo los tipos con Pokémon, leídos de /api/categorias', () => {
    expect(component.tipos()).toEqual(['Normal', 'Fuego', 'Agua', 'Planta', 'Eléctrico', 'Veneno', 'Fantasma']);
  });

  it('muestra los primeros nueve de los dieciséis Pokémon de demostración', () => {
    expect(component.estado()).toBe('listo');
    expect(component.resultados()).toHaveLength(16);
    expect(fixture.nativeElement.querySelectorAll('article.product')).toHaveLength(9);
  });

  it('muestra imágenes oficiales locales con texto alternativo', () => {
    const imagenes = fixture.nativeElement.querySelectorAll('img.pokemon-art') as NodeListOf<HTMLImageElement>;
    expect(imagenes).toHaveLength(9);
    expect(imagenes[0].getAttribute('src')).toBe('/images/pokemon/25.png');
    expect(imagenes[0].alt).toBe('Ilustración oficial de Pikachu');
    expect(fixture.nativeElement.querySelector('a[href="https://pokeapi.co/"]')).toBeTruthy();
  });

  it('busca sin distinguir mayúsculas, acentos ni espacios externos', () => {
    component.busqueda.set(' PÍKÁCHU ');
    expect(component.resultados().map((pokemon) => pokemon.nombre)).toEqual(['Pikachu']);
    component.busqueda.set('#0001');
    expect(component.resultados()[0].nombre).toBe('Bulbasaur');
  });

  it('aplica tipo, precio y disponibilidad conjuntamente', () => {
    component.cambiarTipo('Veneno', true);
    component.formulario.patchValue({ minimo: '300', maximo: '650', soloDisponibles: true });
    component.aplicarFiltros();
    expect(component.resultados().map((pokemon) => pokemon.nombre)).toEqual(['Bulbasaur', 'Ivysaur', 'Gastly']);
  });

  it('combina tipos como alternativas y no duplica resultados', () => {
    component.cambiarTipo('Planta', true);
    component.cambiarTipo('Veneno', true);
    component.cambiarTipo('Planta', true);
    component.aplicarFiltros();
    expect(component.resultados().map((pokemon) => pokemon.nombre)).toEqual(['Bulbasaur', 'Gengar', 'Ivysaur', 'Venusaur', 'Gastly']);
  });

  it('no aplica rangos invertidos, negativos, decimales ni valores no seguros', () => {
    for (const [minimo, maximo] of [['500', '100'], ['-1', '500'], ['1.5', '500'], ['abc', '500'], ['9007199254740992', '']]) {
      component.formulario.patchValue({ minimo, maximo });
      component.aplicarFiltros();
      expect(component.formulario.invalid).toBe(true);
      expect(component.resultados()).toHaveLength(16);
    }
  });

  it('incluye ambos extremos del rango y permite un precio máximo de cero', () => {
    component.formulario.patchValue({ minimo: '300', maximo: '300' });
    component.aplicarFiltros();
    expect(component.resultados()).toHaveLength(2);
    component.formulario.patchValue({ minimo: '', maximo: '0' });
    component.aplicarFiltros();
    expect(component.resultados()).toHaveLength(0);
  });

  it('ordena sin mutar el catálogo original', () => {
    component.orden.set('precio-desc');
    expect(component.resultados()[0].nombre).toBe('Venusaur');
    expect(component.pokemons()[0].nombre).toBe('Pikachu');
  });

  it('pagina sin repetir ni omitir Pokémon y permite volver', () => {
    const primera = component.pokemonsPagina();
    const anterior = fixture.nativeElement.querySelector('.pagination .anterior') as HTMLButtonElement;
    expect(anterior.disabled).toBe(true);
    (fixture.nativeElement.querySelector('.pagination .siguiente') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.paginaActual()).toBe(2);
    expect(component.pokemonsPagina()).toHaveLength(7);
    expect(fixture.nativeElement.querySelectorAll('article.product')).toHaveLength(7);
    expect([...primera, ...component.pokemonsPagina()]).toEqual(component.resultados());
    expect(fixture.nativeElement.querySelector('[aria-current="page"]').textContent.trim()).toBe('2');
    expect(fixture.nativeElement.querySelector('.results-line').textContent).toContain('Mostrando 10–16 de 16');
    expect((fixture.nativeElement.querySelector('.pagination .ultima') as HTMLButtonElement).disabled).toBe(true);
    anterior.click();
    fixture.detectChanges();
    expect(component.paginaActual()).toBe(1);
  });

  it('ignora páginas inválidas', () => {
    for (const pagina of [0, -1, 3, 1.5, NaN]) component.cambiarPagina(pagina);
    expect(component.paginaActual()).toBe(1);
  });

  it('vuelve a la primera página al buscar, ordenar o aplicar filtros', () => {
    component.cambiarPagina(2);
    component.busqueda.set('Pikachu');
    fixture.detectChanges();
    expect(component.paginaActual()).toBe(1);
    expect(component.pokemonsPagina()[0].nombre).toBe('Pikachu');
    expect(fixture.nativeElement.querySelector('.pagination nav')).toBeNull();
    component.busqueda.set('');
    component.cambiarPagina(2);
    component.orden.set('precio-desc');
    expect(component.paginaActual()).toBe(1);
    expect(component.pokemonsPagina()).toEqual(component.resultados().slice(0, 9));
    component.cambiarPagina(2);
    component.cambiarTipo('Agua', true);
    component.aplicarFiltros();
    expect(component.paginaActual()).toBe(1);
    expect(component.pokemonsPagina()).toHaveLength(3);
  });

  it('no muestra paginación si no hay resultados', () => {
    component.cambiarPagina(2);
    component.busqueda.set('no-existe');
    fixture.detectChanges();
    expect(component.paginaActual()).toBe(1);
    expect(component.pokemonsPagina()).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('.pagination nav')).toBeNull();
  });

  it('muestra ausencia de resultados y permite restablecer todos los filtros', () => {
    component.busqueda.set('no-existe');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No encontramos Pokémon');
    component.limpiarFiltros();
    expect(component.resultados()).toHaveLength(16);
    expect(component.cantidadFiltros()).toBe(0);
  });

  it('muestra carga, error y recuperación al volver a intentar', async () => {
    component.cargar(true);
    expect(component.estado()).toBe('cargando');
    await vi.advanceTimersByTimeAsync(400);
    fixture.detectChanges();
    expect(component.estado()).toBe('error');
    expect(fixture.nativeElement.textContent).toContain('No pudimos cargar el catálogo');
    component.cargar();
    await vi.advanceTimersByTimeAsync(400);
    expect(component.estado()).toBe('listo');
  });

  it('cancela la consulta anterior para que no sobrescriba la más reciente', async () => {
    component.cargar(true);
    component.cargar();
    await vi.advanceTimersByTimeAsync(400);
    expect(component.estado()).toBe('listo');
    expect(component.pokemons()).toHaveLength(16);
  });

  function abrirFicha(nombre = 'Pikachu'): HTMLDialogElement {
    const dialogo = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    // JSDOM no implementa el foco ni la capa modal del navegador.
    dialogo.showModal = vi.fn(() => dialogo.setAttribute('open', ''));
    dialogo.close = vi.fn(() => {
      dialogo.removeAttribute('open');
      dialogo.dispatchEvent(new Event('close'));
    });
    const boton = fixture.nativeElement.querySelector(`[aria-label="Ver ficha de ${nombre}"]`) as HTMLButtonElement;
    boton.focus();
    boton.click();
    fixture.detectChanges();
    return dialogo;
  }

  it('abre una ficha sin navegación y conserva la búsqueda al cerrarla', () => {
    component.busqueda.set('Pikachu');
    fixture.detectChanges();
    const dialogo = abrirFicha();
    expect(dialogo.open).toBe(true);
    expect(dialogo.querySelector('h2')?.textContent).toBe('Pikachu');
    expect(dialogo.querySelector('img')?.getAttribute('src')).toBe('/images/pokemon/25.png');
    expect(document.body.style.overflow).toBe('hidden');
    (dialogo.querySelector('[aria-label="Cerrar ficha"]') as HTMLButtonElement).click();
    expect(dialogo.open).toBe(false);
    expect(document.body.style.overflow).not.toBe('hidden');
    expect(component.busqueda()).toBe('Pikachu');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Ver ficha de Pikachu');
  });

  it('agrega la cantidad elegida al carrito desde la ficha', () => {
    const dialogo = abrirFicha();
    (dialogo.querySelector('[aria-label="Aumentar cantidad"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (dialogo.querySelector('.add') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(TestBed.inject(TraerCarrito).cantidadDe(25)).toBe(2);
    expect(dialogo.querySelector('[role="status"]')?.textContent).toContain('Se agregó Pikachu');
    dialogo.close();
  });

  it('muestra el estado agotado en la ficha', () => {
    const dialogo = abrirFicha('Gengar');
    const boton = dialogo.querySelector('.add') as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain('Agotado');
    dialogo.close();
  });

  it('cierra al pulsar el fondo, pero no el contenido', () => {
    const dialogo = abrirFicha();
    dialogo.querySelector('.sheet')?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    (dialogo.querySelector('h2') as HTMLElement).click();
    expect(dialogo.open).toBe(true);
    dialogo.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    dialogo.click();
    expect(dialogo.open).toBe(false);
  });

  it('filtra solo los favoritos del usuario y cuenta el filtro', async () => {
    servidor.favoritos.push({ usuarioId: 1, pokemonId: 25 }, { usuarioId: 1, pokemonId: 4 });
    await TestBed.inject(ValidarUsuario).iniciarSesion('ash', 'pikachu123');
    TestBed.tick(); // ejecuta el effect que carga los favoritos al iniciar sesión
    await esperarRespuestas();
    component.formulario.controls.soloFavoritos.setValue(true);
    component.aplicarFiltros();
    expect(component.resultados().map((p) => p.id).sort((a, b) => a - b)).toEqual([4, 25]);
    expect(component.cantidadFiltros()).toBe(1);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('app-boton-favorito button[aria-pressed="true"]')).toHaveLength(2);
  });

  it('con muchos resultados no desborda: 4 números, primera y última', async () => {
    const base = servidor.pokemons[0];
    for (let i = 0; i < 209; i++) servidor.pokemons.push({ ...base, id: 1000 + i, nombre: `Pokémon ${i}` });
    component.cargar();
    await vi.advanceTimersByTimeAsync(400);
    fixture.detectChanges();
    expect(component.totalPaginas()).toBe(25);
    const numeros = () => [...fixture.nativeElement.querySelectorAll('.pagination .numero')].map((b: Element) => b.textContent?.trim());
    expect(numeros()).toEqual(['1', '2', '3', '4']);
    (fixture.nativeElement.querySelector('.pagination .ultima') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(component.paginaActual()).toBe(25);
    expect(numeros()).toEqual(['22', '23', '24', '25']);
    expect(component.pokemonsPagina()).toHaveLength(9);
    component.cambiarPagina(4);
    fixture.detectChanges();
    expect(numeros()).toEqual(['3', '4', '5', '6']);
    (fixture.nativeElement.querySelector('.pagination .primera') as HTMLButtonElement).click();
    expect(component.paginaActual()).toBe(1);
  });
});
