import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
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

  readonly misPedidos = computed(() => {
    const usuario = this.usuarioService.usuarioActual();
    if (!usuario) return [];
    return this.comprasService.obtenerPorUsuario(usuario.id);
  });
}
