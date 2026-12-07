import { Component, computed, DestroyRef, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors } from '@angular/forms';
import { FichaPokemon } from '../ficha-pokemon/ficha-pokemon';
import { Subscription } from 'rxjs';
import { FiltrosCatalogo } from '../interfaces/filtros-catalogo';
import { Pokemon, TipoPokemon } from '../interfaces/pokemon';
import { TraerCarrito } from '../servicios/traer-carrito';
import { TraerPokemons } from '../servicios/traer-pokemons';
import { TraerCategorias } from '../servicios/traer-categorias';
import { FiltrosPokemon } from '../filtros-pokemon/filtros-pokemon';
import { InsigniasTipo } from '../insignias-tipo/insignias-tipo';
import { BotonFavorito } from '../boton-favorito/boton-favorito';
import { Paginacion } from '../paginacion/paginacion';
import { TraerFavoritos } from '../servicios/traer-favoritos';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { fondoTipos } from '../servicios/multimedia';

function validarPrecios(control: AbstractControl): ValidationErrors | null {
  const { minimo, maximo } = control.value as { minimo: string; maximo: string };
  if ([minimo, maximo].some((valor) => valor !== '' && (!/^\d+$/.test(valor) || !Number.isSafeInteger(Number(valor))))) {
    return { precioInvalido: true };
  }
  return minimo !== '' && maximo !== '' && Number(minimo) > Number(maximo) ? { rangoInvalido: true } : null;
}

const FILTROS_INICIALES: FiltrosCatalogo = { tipos: [], minimo: 0, maximo: Infinity, soloDisponibles: false, soloFavoritos: false };

@Component({
  imports: [ReactiveFormsModule, DecimalPipe, FichaPokemon, FiltrosPokemon, InsigniasTipo, BotonFavorito, Paginacion],
  selector: 'app-lista-pokemons',
  styleUrl: './lista-pokemons.css',
  templateUrl: './lista-pokemons.html',
})
export class ListaPokemons {
  protected readonly ficha = viewChild.required(FichaPokemon);
  private readonly servicio = inject(TraerPokemons);
  protected readonly carrito = inject(TraerCarrito);
  private readonly destroyRef = inject(DestroyRef);
  private consulta?: Subscription;

  protected readonly fondo = fondoTipos;
  private readonly favoritos = inject(TraerFavoritos);
  protected readonly sesionIniciada = inject(ValidarUsuario).estaAutenticado;
  private readonly categorias = inject(TraerCategorias);
  /** Tipos con Pokémon disponibles, leídos de /api/categorias. */
  readonly tipos = this.categorias.conPokemons;
  readonly pokemons = computed(() => (this.estado() === 'listo' ? this.servicio.catalogoActivo() : this.pokemonsCarga()));
  private readonly pokemonsCarga = signal<Pokemon[]>([]);
  readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  readonly busqueda = signal('');
  readonly orden = signal('destacados');
  readonly filtrosAbiertos = signal(false);
  readonly filtros = signal<FiltrosCatalogo>(FILTROS_INICIALES);
  readonly mensajeFiltros = signal('');
  readonly avisoCarrito = signal<{ id: number; texto: string; error: boolean } | null>(null);

  readonly formulario = new FormGroup({
    tipos: new FormControl<TipoPokemon[]>([], { nonNullable: true }),
    minimo: new FormControl('', { nonNullable: true }),
    maximo: new FormControl('', { nonNullable: true }),
    soloDisponibles: new FormControl(false, { nonNullable: true }),
    soloFavoritos: new FormControl(false, { nonNullable: true }),
  }, { validators: validarPrecios });

  readonly cantidadFiltros = computed(() => {
    const filtro = this.filtros();
    return filtro.tipos.length + Number(filtro.minimo > 0) + Number(Number.isFinite(filtro.maximo)) + Number(filtro.soloDisponibles)
      + Number(filtro.soloFavoritos);
  });

  readonly resultados = computed(() => {
    const termino = this.normalizar(this.busqueda().trim()).replace(/^#/, '');
    const filtro = this.filtros();
    const favoritos = this.favoritos.ids();
    const resultado = this.pokemons().filter((pokemon) => {
      const coincideBusqueda = !termino || this.normalizar(pokemon.nombre).includes(termino)
        || (/^\d+$/.test(termino) && pokemon.id === Number(termino));
      return coincideBusqueda && (!filtro.tipos.length || pokemon.tipos.some((tipo) => filtro.tipos.includes(tipo)))
        && pokemon.precio >= filtro.minimo && pokemon.precio <= filtro.maximo
        && (!filtro.soloDisponibles || pokemon.stock > 0)
        && (!filtro.soloFavoritos || favoritos.has(pokemon.id));
    });
    const orden = this.orden();
    if (orden === 'precio-asc') resultado.sort((a, b) => a.precio - b.precio);
    if (orden === 'precio-desc') resultado.sort((a, b) => b.precio - a.precio);
    if (orden === 'nombre') resultado.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    if (orden === 'numero') resultado.sort((a, b) => a.id - b.id);
    return resultado;
  });

  readonly porPagina = 9;
  readonly paginaActual = linkedSignal(() => {
    this.resultados();
    return 1;
  });
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.resultados().length / this.porPagina)));
  readonly inicioPagina = computed(() => (this.paginaActual() - 1) * this.porPagina);
  readonly finPagina = computed(() => Math.min(this.inicioPagina() + this.porPagina, this.resultados().length));
  readonly pokemonsPagina = computed(() => this.resultados().slice(this.inicioPagina(), this.finPagina()));

  cambiarPagina(pagina: number): void {
    if (!Number.isInteger(pagina) || pagina < 1 || pagina > this.totalPaginas()) return;
    this.paginaActual.set(pagina);
    // Al cambiar de página se vuelve al inicio de los resultados (la paginación está abajo).
    document.querySelector('.catalog')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  constructor() {
    this.cargar();
    this.categorias.cargar();
  }

  cargar(simularError = false): void {
    this.consulta?.unsubscribe();
    this.estado.set('cargando');
    this.consulta = this.servicio.obtenerPokemons(simularError).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (pokemons) => { this.pokemonsCarga.set(pokemons); this.estado.set('listo'); },
      error: () => { this.pokemonsCarga.set([]); this.estado.set('error'); },
    });
  }

  cambiarTipo(tipo: TipoPokemon, seleccionado: boolean): void {
    const actuales = this.formulario.controls.tipos.value;
    this.formulario.controls.tipos.setValue(seleccionado ? [...new Set([...actuales, tipo])] : actuales.filter((actual) => actual !== tipo));
  }

  aplicarFiltros(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;
    const valores = this.formulario.getRawValue();
    this.filtros.set({
      tipos: [...valores.tipos], minimo: valores.minimo === '' ? 0 : Number(valores.minimo),
      maximo: valores.maximo === '' ? Infinity : Number(valores.maximo), soloDisponibles: valores.soloDisponibles,
      soloFavoritos: valores.soloFavoritos,
    });
    this.mensajeFiltros.set('Filtros aplicados.');
  }

  limpiarFiltros(): void {
    this.formulario.reset({ tipos: [], minimo: '', maximo: '', soloDisponibles: false, soloFavoritos: false });
    this.filtros.set(FILTROS_INICIALES);
    this.busqueda.set('');
    this.orden.set('destacados');
    this.mensajeFiltros.set('Búsqueda y filtros restablecidos.');
  }

  agregarAlCarrito(pokemon: Pokemon): void {
    const res = this.carrito.agregar(pokemon, 1);
    this.avisoCarrito.set({ id: pokemon.id, texto: res.mensaje, error: !res.ok });
  }

  private normalizar(valor: string): string {
    return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  }
}
