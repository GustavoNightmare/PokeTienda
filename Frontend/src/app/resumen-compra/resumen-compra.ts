import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Compras } from '../interfaces/compras';
import { ListaCarrito } from '../lista-carrito/lista-carrito';
import { TraerCarrito } from '../servicios/traer-carrito';
import { TraerCompras } from '../servicios/traer-compras';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { EntradaValidada } from '../entrada-validada';
import { NOMBRE_PERSONA } from '../validaciones-formulario';

@Component({
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink, ListaCarrito, EntradaValidada],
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
    this.formularioEntrega.reset();
  }
}
