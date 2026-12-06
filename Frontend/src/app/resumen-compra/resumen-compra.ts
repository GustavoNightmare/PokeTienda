import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Compras } from '../interfaces/compras';
import { ListaCarrito } from '../lista-carrito/lista-carrito';
import { TraerPokemons } from '../servicios/traer-pokemons';
import { AperturaPokebola, PokemonRevelado } from '../apertura-pokebola/apertura-pokebola';
import { TraerCarrito } from '../servicios/traer-carrito';
import { TraerCompras } from '../servicios/traer-compras';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { EntradaValidada } from '../entrada-validada';
import { NOMBRE_PERSONA } from '../validaciones-formulario';

@Component({
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink, ListaCarrito, EntradaValidada, AperturaPokebola],
  selector: 'app-resumen-compra',
  styleUrl: './resumen-compra.css',
  templateUrl: './resumen-compra.html',
})
export class ResumenCompra {
  private readonly fb = inject(FormBuilder);
  protected readonly carrito = inject(TraerCarrito);
  protected readonly usuarioService = inject(ValidarUsuario);
  private readonly comprasService = inject(TraerCompras);

  protected readonly pedidoConfirmado = signal<Compras | null>(null);
  protected readonly errorCompra = signal('');
  protected readonly enviando = signal(false);
  protected readonly mensajePaseo = signal('');
  /** Animación de la Pokébola abriéndose justo después de confirmar. */
  protected readonly mostrarApertura = signal(false);
  protected readonly revelados = computed<PokemonRevelado[]>(() => (this.pedidoConfirmado()?.detalles ?? []).map((d) => {
    const p = this.catalogo.obtenerPorId(d.pokemonId);
    return { nombre: d.nombre, sprite: p?.spriteFrente || d.imagen, pixel: !!p?.spriteFrente, grito: p?.grito };
  }));
  private readonly catalogo = inject(TraerPokemons);
  protected spriteDe(pokemonId: number, imagen: string): string {
    return this.catalogo.obtenerPorId(pokemonId)?.spriteFrente || imagen;
  }
  protected esSprite(pokemonId: number): boolean {
    return !!this.catalogo.obtenerPorId(pokemonId)?.spriteFrente;
  }
  protected readonly paseandoLleno = computed(
    () => this.usuarioService.acompanantes().length >= this.usuarioService.maxAcompanantes
  );

  protected estaPaseando(pokemonId: number): boolean {
    return this.usuarioService.acompanantes().some((i) => i.pokemonId === pokemonId);
  }

  /** Recién comprado: lo saca de la Pokébola para que pasee por la tienda. */
  protected async sacarAPasear(pokemonId: number): Promise<void> {
    const res = await this.usuarioService.cambiarAcompanante(pokemonId, true);
    this.mensajePaseo.set(res.ok ? '¡Yo te elijo! Tu nuevo Pokémon ya está paseando por la tienda.' : (res.error ?? ''));
  }

  protected readonly formularioEntrega = this.fb.nonNullable.group({
    nombreDestinatario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100), Validators.pattern(NOMBRE_PERSONA)]],
    telefono: ['', [Validators.required, Validators.pattern(/^\d{7,15}$/)]],
    ciudad: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80), Validators.pattern(/\S/)]],
    direccion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(150), Validators.pattern(/\S/)]],
    notas: ['', [Validators.maxLength(200)]],
  });

  protected readonly saldoInsuficiente = computed(() => {
    const usuario = this.usuarioService.usuarioActual();
    if (!usuario) return false;
    return usuario.creditos < this.carrito.totalCreditos();
  });

  protected invalido(campo: keyof typeof this.formularioEntrega.controls): boolean {
    const control = this.formularioEntrega.controls[campo];
    return control.touched && control.invalid;
  }

  protected async confirmarCompra(): Promise<void> {
    this.errorCompra.set('');
    this.formularioEntrega.markAllAsTouched();
    if (this.formularioEntrega.invalid || this.enviando()) return;

    const usuario = this.usuarioService.usuarioActual();
    if (!usuario) {
      this.errorCompra.set('Debes iniciar sesión para confirmar tu pedido.');
      return;
    }

    this.enviando.set(true);
    const res = await this.comprasService.confirmarPedido(
      usuario,
      this.carrito.items(),
      this.formularioEntrega.getRawValue()
    );
    this.enviando.set(false);

    if (!res.ok || !res.pedido) {
      this.errorCompra.set(res.error ?? 'No se pudo confirmar el pedido.');
      return;
    }

    this.pedidoConfirmado.set(res.pedido);
    this.mostrarApertura.set(true);
    this.formularioEntrega.reset();
  }
}
