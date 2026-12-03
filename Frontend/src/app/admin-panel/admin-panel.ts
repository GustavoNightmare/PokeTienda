import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EstadoPedido } from '../interfaces/compras';
import { Pokemon, TipoPokemon } from '../interfaces/pokemon';
import { TraerCarrito } from '../servicios/traer-carrito';
import { TraerCompras } from '../servicios/traer-compras';
import { TraerPokemons } from '../servicios/traer-pokemons';
import { ValidarUsuario } from '../servicios/validar-usuario';

/** Acepta solo enteros (sin punto decimal ni signo). */
const SOLO_ENTEROS = /^\d+$/;
/** Ruta local (/images/...) o URL http(s). */
const RUTA_IMAGEN = /^(\/|https?:\/\/)\S+$/;
const URL_ARTE_OFICIAL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';

@Component({
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink],
  selector: 'app-admin-panel',
  styleUrl: './admin-panel.css',
  templateUrl: './admin-panel.html',
})
export class AdminPanel {
  private readonly fb = inject(FormBuilder);
  protected readonly usuarioService = inject(ValidarUsuario);
  protected readonly catalogoService = inject(TraerPokemons);
  protected readonly comprasService = inject(TraerCompras);
  private readonly carritoService = inject(TraerCarrito);

  protected readonly pestana = signal<'catalogo' | 'pedidos'>('catalogo');
  protected readonly editandoId = signal<number | null>(null);
  protected readonly mensajeAdmin = signal<{ texto: string; error: boolean } | null>(null);
  protected readonly busqueda = signal('');
  private readonly paginaSolicitada = signal(1);
  protected readonly porPagina = 9;
  protected readonly pokemonFiltrados = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase('es');
    const numero = texto.replace(/^#/, '');
    return this.catalogoService.catalogo().filter((pokemon) =>
      pokemon.nombre.toLocaleLowerCase('es').includes(texto) ||
      (numero !== '' && /^\d+$/.test(numero) && pokemon.id === Number(numero))
    );
  });
  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.pokemonFiltrados().length / this.porPagina)));
  protected readonly pagina = computed(() => Math.min(this.paginaSolicitada(), this.totalPaginas()));
  protected readonly pokemonPagina = computed(() => this.pokemonFiltrados().slice(
    (this.pagina() - 1) * this.porPagina, this.pagina() * this.porPagina
  ));

  protected buscar(texto: string): void {
    this.busqueda.set(texto);
    this.paginaSolicitada.set(1);
  }

  protected cambiarPagina(delta: number): void {
    this.paginaSolicitada.set(Math.max(1, Math.min(this.totalPaginas(), this.pagina() + delta)));
  }

  readonly tiposDisponibles: TipoPokemon[] = ['Planta', 'Veneno', 'Fuego', 'Agua', 'Eléctrico', 'Fantasma', 'Normal'];
  readonly imagenesLocales = [
    { label: 'Pikachu (#25)', value: '/images/pokemon/25.png', ilustracion: 'pikachu' },
    { label: 'Bulbasaur (#1)', value: '/images/pokemon/1.png', ilustracion: 'bulbasaur' },
    { label: 'Charmander (#4)', value: '/images/pokemon/4.png', ilustracion: 'charmander' },
    { label: 'Squirtle (#7)', value: '/images/pokemon/7.png', ilustracion: 'squirtle' },
    { label: 'Gengar (#94)', value: '/images/pokemon/94.png', ilustracion: 'gengar' },
    { label: 'Eevee (#133)', value: '/images/pokemon/133.png', ilustracion: 'eevee' },
  ];
  readonly estadosPedido: EstadoPedido[] = ['Confirmado', 'En preparación', 'Entregado'];

  protected readonly formulario = this.fb.nonNullable.group({
    id: [null as number | null, [Validators.required, Validators.min(1), Validators.max(9999), Validators.pattern(SOLO_ENTEROS)]],
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60), Validators.pattern(/\S/)]],
    tipos: [['Normal'] as TipoPokemon[], [Validators.required]],
    precio: [300, [Validators.required, Validators.min(1), Validators.pattern(SOLO_ENTEROS)]],
    stock: [5, [Validators.required, Validators.min(0), Validators.pattern(SOLO_ENTEROS)]],
    imagen: ['/images/pokemon/133.png', [Validators.required, Validators.pattern(RUTA_IMAGEN)]],
    descripcion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(240), Validators.pattern(/\S/)]],
  });

  protected toggleTipo(tipo: TipoPokemon, seleccionado: boolean): void {
    const actuales = this.formulario.controls.tipos.value;
    const siguientes = seleccionado
      ? [...new Set([...actuales, tipo])]
      : actuales.filter((t) => t !== tipo);
    this.formulario.controls.tipos.setValue(siguientes);
  }

  protected invalido(campo: keyof typeof this.formulario.controls): boolean {
    const control = this.formulario.controls[campo];
    return control.touched && control.invalid;
  }

  protected esImagenLocal(ruta: string): boolean {
    return this.imagenesLocales.some((i) => i.value === ruta);
  }

  protected seleccionarImagen(ruta: string): void {
    if (ruta) this.formulario.controls.imagen.setValue(ruta);
  }

  /** Completa la imagen con la ilustración oficial de PokeAPI según el número de Pokédex. */
  protected usarArteOficial(): void {
    const id = this.formulario.getRawValue().id;
    if (!id || !Number.isInteger(Number(id))) {
      this.mensajeAdmin.set({ texto: 'Escribe primero un número de Pokédex válido.', error: true });
      return;
    }
    this.formulario.controls.imagen.setValue(`${URL_ARTE_OFICIAL}/${id}.png`);
    this.formulario.controls.imagen.markAsTouched();
  }

  /** La ilustración (colores de la tarjeta) depende de la imagen elegida; si es externa usa el estilo neutro. */
  private ilustracionPara(ruta: string): string {
    return this.imagenesLocales.find((i) => i.value === ruta)?.ilustracion ?? 'generica';
  }

  protected editarPokemon(pokemon: Pokemon): void {
    this.editandoId.set(pokemon.id);
    this.mensajeAdmin.set(null);
    this.formulario.patchValue({
      id: pokemon.id,
      nombre: pokemon.nombre,
      tipos: [...pokemon.tipos],
      precio: pokemon.precio,
      stock: pokemon.stock,
      imagen: pokemon.imagen,
      descripcion: pokemon.descripcion,
    });
    this.formulario.controls.id.disable();
  }

  protected cancelarEdicion(): void {
    this.editandoId.set(null);
    this.formulario.controls.id.enable();
    this.formulario.reset({
      id: null,
      nombre: '',
      tipos: ['Normal'],
      precio: 300,
      stock: 5,
      imagen: '/images/pokemon/133.png',
      descripcion: '',
    });
  }

  protected guardarPokemon(): void {
    this.mensajeAdmin.set(null);
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid || this.formulario.controls.tipos.value.length === 0) {
      this.mensajeAdmin.set({ texto: 'Completa todos los campos y elige al menos un tipo.', error: true });
      return;
    }

    const raw = this.formulario.getRawValue();
    const idEdit = this.editandoId();

    if (idEdit !== null) {
      this.catalogoService.actualizarPokemon(idEdit, {
        nombre: raw.nombre.trim(),
        tipos: raw.tipos,
        precio: Number(raw.precio),
        stock: Number(raw.stock),
        imagen: raw.imagen,
        ilustracion: this.ilustracionPara(raw.imagen),
        descripcion: raw.descripcion.trim(),
      });
      this.carritoService.sincronizarConCatalogo(this.catalogoService.catalogoActivo());
      this.mensajeAdmin.set({ texto: `Se actualizó ${raw.nombre} correctamente.`, error: false });
      this.cancelarEdicion();
      return;
    }

    const res = this.catalogoService.agregarPokemon({
      id: Number(raw.id),
      nombre: raw.nombre.trim(),
      tipos: raw.tipos,
      precio: Number(raw.precio),
      stock: Number(raw.stock),
      imagen: raw.imagen,
      ilustracion: this.ilustracionPara(raw.imagen),
      descripcion: raw.descripcion.trim(),
      activo: true,
    });

    if (!res.ok) {
      this.mensajeAdmin.set({ texto: res.error ?? 'No se pudo agregar el Pokémon.', error: true });
      return;
    }

    this.mensajeAdmin.set({ texto: `Se agregó ${raw.nombre} al catálogo.`, error: false });
    this.cancelarEdicion();
  }

  protected ajustarStock(id: number, delta: number): void {
    this.catalogoService.ajustarStock(id, delta);
    this.carritoService.sincronizarConCatalogo(this.catalogoService.catalogoActivo());
  }

  protected alternarEstado(pokemon: Pokemon): void {
    const nuevoEstado = !pokemon.activo;
    this.catalogoService.cambiarEstado(pokemon.id, nuevoEstado);
    this.carritoService.sincronizarConCatalogo(this.catalogoService.catalogoActivo());
    this.mensajeAdmin.set({
      texto: nuevoEstado
        ? `${pokemon.nombre} vuelve a estar visible en el catálogo.`
        : `${pokemon.nombre} fue deshabilitado del catálogo (se conserva en historiales e inventarios).`,
      error: false,
    });
  }

  protected cambiarEstadoPedido(pedidoId: string, estado: string): void {
    this.comprasService.actualizarEstado(pedidoId, estado as EstadoPedido);
  }
}
