import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Categoria } from '../interfaces/categoria';
import { EstadoPedido } from '../interfaces/compras';
import { Pokemon, TipoPokemon } from '../interfaces/pokemon';
import { Usuarios } from '../interfaces/usuarios';
import { Resultado } from '../servicios/api';
import { TraerCategorias } from '../servicios/traer-categorias';
import { TraerCompras } from '../servicios/traer-compras';
import { TraerPokemons } from '../servicios/traer-pokemons';
import { TraerUsuarios } from '../servicios/traer-usuarios';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { NOMBRE_PERSONA } from '../validaciones-formulario';

/** Acepta solo enteros (sin punto decimal ni signo). */
const SOLO_ENTEROS = /^\d+$/;
/** Ruta local (/images/...) o URL http(s). */
const RUTA_IMAGEN = /^(\/|https?:\/\/)\S+$/;
const URL_ARTE_OFICIAL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';
const RECARGA_DEMO = 500;

type Pestana = 'catalogo' | 'categorias' | 'pedidos' | 'usuarios';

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
  protected readonly categoriasService = inject(TraerCategorias);
  protected readonly usuariosService = inject(TraerUsuarios);

  protected readonly pestana = signal<Pestana>('catalogo');
  protected readonly cargando = signal(true);
  protected readonly ocupado = signal(false);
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

  readonly tiposDisponibles = this.categoriasService.nombres;
  readonly imagenesLocales = [
    { label: 'Pikachu (#25)', value: '/images/pokemon/25.png', ilustracion: 'pikachu' },
    { label: 'Bulbasaur (#1)', value: '/images/pokemon/1.png', ilustracion: 'bulbasaur' },
    { label: 'Charmander (#4)', value: '/images/pokemon/4.png', ilustracion: 'charmander' },
    { label: 'Squirtle (#7)', value: '/images/pokemon/7.png', ilustracion: 'squirtle' },
    { label: 'Gengar (#94)', value: '/images/pokemon/94.png', ilustracion: 'gengar' },
    { label: 'Eevee (#133)', value: '/images/pokemon/133.png', ilustracion: 'eevee' },
  ];
  readonly estadosPedido: EstadoPedido[] = ['Confirmado', 'En preparación', 'Entregado'];
  readonly recargaDemo = RECARGA_DEMO;

  protected readonly formulario = this.fb.nonNullable.group({
    id: [null as number | null, [Validators.required, Validators.min(1), Validators.max(9999), Validators.pattern(SOLO_ENTEROS)]],
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60), Validators.pattern(/\S/)]],
    tipos: [['Normal'] as TipoPokemon[], [Validators.required]],
    precio: [300, [Validators.required, Validators.min(1), Validators.pattern(SOLO_ENTEROS)]],
    stock: [5, [Validators.required, Validators.min(0), Validators.pattern(SOLO_ENTEROS)]],
    imagen: ['/images/pokemon/133.png', [Validators.required, Validators.pattern(RUTA_IMAGEN)]],
    descripcion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(240), Validators.pattern(/\S/)]],
  });

  protected readonly categoriaEditando = signal<Categoria | null>(null);
  protected readonly nombreCategoria = this.fb.nonNullable.control('', [
    Validators.required, Validators.minLength(2), Validators.maxLength(40), Validators.pattern(NOMBRE_PERSONA),
  ]);

  constructor() {
    this.recargarTodo();
  }

  protected async recargarTodo(): Promise<void> {
    this.cargando.set(true);
    const resultados = await Promise.all([
      this.catalogoService.cargarTodos(),
      this.categoriasService.cargar(),
      this.comprasService.cargarTodos(),
      this.usuariosService.cargar(),
    ]);
    const fallo = resultados.find((r) => !r.ok);
    if (fallo) this.mensajeAdmin.set({ texto: fallo.error ?? 'No se pudo cargar la información.', error: true });
    this.cargando.set(false);
  }

  protected buscar(texto: string): void {
    this.busqueda.set(texto);
    this.paginaSolicitada.set(1);
  }

  protected cambiarPagina(delta: number): void {
    this.paginaSolicitada.set(Math.max(1, Math.min(this.totalPaginas(), this.pagina() + delta)));
  }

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
  private ilustracionPara(ruta: string): string | undefined {
    return this.imagenesLocales.find((i) => i.value === ruta)?.ilustracion;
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

  protected async guardarPokemon(): Promise<void> {
    this.mensajeAdmin.set(null);
    this.formulario.markAllAsTouched();
    const tipos = this.formulario.controls.tipos.value;
    if (this.formulario.invalid || tipos.length === 0 || tipos.length > 2) {
      this.mensajeAdmin.set({ texto: 'Completa todos los campos y elige uno o dos tipos.', error: true });
      return;
    }

    const raw = this.formulario.getRawValue();
    const idEdit = this.editandoId();
    const datos = {
      nombre: raw.nombre.trim(),
      tipos: raw.tipos,
      precio: Number(raw.precio),
      stock: Number(raw.stock),
      imagen: raw.imagen.trim(),
      ilustracion: this.ilustracionPara(raw.imagen),
      descripcion: raw.descripcion.trim(),
    };

    const res = await this.ejecutar(() => idEdit !== null
      ? this.catalogoService.actualizarPokemon(idEdit, datos)
      : this.catalogoService.agregarPokemon({ ...datos, id: Number(raw.id) }));
    if (!res.ok) return;

    this.mensajeAdmin.set({
      texto: idEdit !== null ? `Se actualizó ${raw.nombre} correctamente.` : `Se agregó ${raw.nombre} al catálogo.`,
      error: false,
    });
    this.cancelarEdicion();
    this.categoriasService.cargar();
  }

  protected ajustarStock(id: number, delta: number): void {
    this.ejecutar(() => this.catalogoService.ajustarStock(id, delta));
  }

  protected async alternarEstado(pokemon: Pokemon): Promise<void> {
    const nuevoEstado = !pokemon.activo;
    const res = await this.ejecutar(() => this.catalogoService.cambiarEstado(pokemon.id, nuevoEstado));
    if (!res.ok) return;
    this.categoriasService.cargar();
    this.mensajeAdmin.set({
      texto: nuevoEstado
        ? `${pokemon.nombre} vuelve a estar visible en el catálogo.`
        : `${pokemon.nombre} fue deshabilitado del catálogo (se conserva en historiales e inventarios).`,
      error: false,
    });
  }

  protected async eliminarPokemon(pokemon: Pokemon): Promise<void> {
    if (!confirm(`¿Eliminar definitivamente a ${pokemon.nombre}? Solo es posible si nunca se ha vendido.`)) return;
    const res = await this.ejecutar(() => this.catalogoService.eliminarPokemon(pokemon.id));
    if (!res.ok) return;
    if (this.editandoId() === pokemon.id) this.cancelarEdicion();
    this.categoriasService.cargar();
    this.mensajeAdmin.set({ texto: `${pokemon.nombre} fue eliminado del catálogo.`, error: false });
  }

  protected cambiarEstadoPedido(pedidoId: number, estado: string): void {
    this.ejecutar(() => this.comprasService.actualizarEstado(pedidoId, estado as EstadoPedido));
  }

  // --- Categorías ---
  protected editarCategoria(categoria: Categoria): void {
    this.categoriaEditando.set(categoria);
    this.nombreCategoria.setValue(categoria.nombre);
    this.mensajeAdmin.set(null);
  }

  protected cancelarCategoria(): void {
    this.categoriaEditando.set(null);
    this.nombreCategoria.reset('');
  }

  protected async guardarCategoria(): Promise<void> {
    this.nombreCategoria.markAsTouched();
    if (this.nombreCategoria.invalid) {
      this.mensajeAdmin.set({ texto: 'El nombre debe tener entre 2 y 40 letras, sin números.', error: true });
      return;
    }
    const nombre = this.nombreCategoria.value.trim();
    const editando = this.categoriaEditando();
    const res = await this.ejecutar(() => editando
      ? this.categoriasService.actualizar(editando.id, nombre)
      : this.categoriasService.crear(nombre));
    if (!res.ok) return;
    this.mensajeAdmin.set({ texto: editando ? `Categoría renombrada a ${nombre}.` : `Se creó la categoría ${nombre}.`, error: false });
    this.cancelarCategoria();
    if (editando) this.catalogoService.cargarTodos();
  }

  protected async eliminarCategoria(categoria: Categoria): Promise<void> {
    if (!confirm(`¿Eliminar la categoría ${categoria.nombre}?`)) return;
    const res = await this.ejecutar(() => this.categoriasService.eliminar(categoria.id));
    if (res.ok) this.mensajeAdmin.set({ texto: `Se eliminó la categoría ${categoria.nombre}.`, error: false });
  }

  // --- Usuarios ---
  protected async abonar(usuario: Usuarios): Promise<void> {
    const res = await this.ejecutar(() => this.usuariosService.abonarCreditos(usuario.id, RECARGA_DEMO));
    if (res.ok) this.mensajeAdmin.set({ texto: `Se abonaron ${RECARGA_DEMO} créditos a @${usuario.usuario}.`, error: false });
  }

  /** Ejecuta una operación contra la API mostrando el error del servidor si falla. */
  private async ejecutar<T extends Resultado>(operacion: () => Promise<T>): Promise<T> {
    this.ocupado.set(true);
    const res = await operacion();
    this.ocupado.set(false);
    if (!res.ok) this.mensajeAdmin.set({ texto: res.error ?? 'La operación no se pudo completar.', error: true });
    return res;
  }
}
