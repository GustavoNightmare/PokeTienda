import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EstadoPedido } from '../interfaces/compras';
import { Pokemon, TipoPokemon } from '../interfaces/pokemon';
import { TraerCarrito } from '../servicios/traer-carrito';
import { TraerCompras } from '../servicios/traer-compras';
import { TraerPokemons } from '../servicios/traer-pokemons';
import { ValidarUsuario } from '../servicios/validar-usuario';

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
    id: [null as number | null, [Validators.required, Validators.min(1), Validators.max(9999)]],
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60), Validators.pattern(/\S/)]],
    tipos: [['Normal'] as TipoPokemon[], [Validators.required]],
    precio: [300, [Validators.required, Validators.min(1)]],
    stock: [5, [Validators.required, Validators.min(0)]],
    imagen: ['/images/pokemon/133.png', [Validators.required]],
    ilustracion: ['eevee'],
    descripcion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(240), Validators.pattern(/\S/)]],
  });

  protected toggleTipo(tipo: TipoPokemon, seleccionado: boolean): void {
    const actuales = this.formulario.controls.tipos.value;
    const siguientes = seleccionado
      ? [...new Set([...actuales, tipo])]
      : actuales.filter((t) => t !== tipo);
    this.formulario.controls.tipos.setValue(siguientes);
  }

  protected seleccionarImagen(ruta: string): void {
    const encontrada = this.imagenesLocales.find((i) => i.value === ruta);
    this.formulario.patchValue({
      imagen: ruta,
      ilustracion: encontrada?.ilustracion ?? 'eevee',
    });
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
      ilustracion: pokemon.ilustracion,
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
      ilustracion: 'eevee',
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
        ilustracion: raw.ilustracion,
        descripcion: raw.descripcion.trim(),
      });
      this.carritoService.sincronizarConCatalogo(this.catalogoService.catalogo());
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
      ilustracion: raw.ilustracion,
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
