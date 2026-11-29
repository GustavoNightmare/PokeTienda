import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TraerCarrito } from '../servicios/traer-carrito';

@Component({
  imports: [DecimalPipe, RouterLink],
  selector: 'app-lista-carrito',
  styleUrl: './lista-carrito.css',
  templateUrl: './lista-carrito.html',
})
export class ListaCarrito {
  protected readonly carrito = inject(TraerCarrito);
  protected readonly aviso = signal('');

  cambiarCantidad(pokemonId: number, nuevaCantidad: number): void {
    const res = this.carrito.actualizarCantidad(pokemonId, nuevaCantidad);
    this.aviso.set(res.ok ? '' : (res.mensaje ?? ''));
  }

  quitar(pokemonId: number): void {
    this.carrito.quitar(pokemonId);
    this.aviso.set('');
  }
}
