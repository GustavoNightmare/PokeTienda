import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TraerCarrito } from '../servicios/traer-carrito';
import { ValidarUsuario } from '../servicios/validar-usuario';

@Component({
  imports: [DecimalPipe, RouterLink, RouterLinkActive],
  selector: 'app-barra-navegacion',
  styleUrl: './barra-navegacion.css',
  templateUrl: './barra-navegacion.html',
})
export class BarraNavegacion {
  protected readonly usuarioService = inject(ValidarUsuario);
  protected readonly carrito = inject(TraerCarrito);
  private readonly router = inject(Router);

  cerrarSesion(): void {
    this.usuarioService.cerrarSesion();
    this.router.navigateByUrl('/catalogo');
  }
}
