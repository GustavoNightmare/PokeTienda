import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TraerCompras } from '../servicios/traer-compras';
import { ValidarUsuario } from '../servicios/validar-usuario';

@Component({
  imports: [DecimalPipe, RouterLink],
  selector: 'app-historial-pedidos',
  styleUrl: './historial-pedidos.css',
  templateUrl: './historial-pedidos.html',
})
export class HistorialPedidos {
  protected readonly usuarioService = inject(ValidarUsuario);
  private readonly comprasService = inject(TraerCompras);

  readonly misPedidos = this.comprasService.misPedidos;
  readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  readonly error = signal('');

  constructor() {
    this.cargar();
  }

  async cargar(): Promise<void> {
    this.estado.set('cargando');
    const res = await this.comprasService.cargarMisPedidos();
    this.error.set(res.error ?? '');
    this.estado.set(res.ok ? 'listo' : 'error');
  }
}
