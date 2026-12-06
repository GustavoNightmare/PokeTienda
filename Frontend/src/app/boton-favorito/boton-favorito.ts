import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TraerFavoritos } from '../servicios/traer-favoritos';
import { ValidarUsuario } from '../servicios/validar-usuario';

/** Corazón para marcar favoritos. Sin sesión, lleva al login y vuelve a la página actual. */
@Component({
  selector: 'app-boton-favorito',
  template: `
    <button
      type="button"
      class="corazon"
      [class.activo]="favorito()"
      [class.latido]="latido()"
      [attr.aria-pressed]="favorito()"
      [attr.aria-label]="(favorito() ? 'Quitar a ' : 'Agregar a ') + nombre() + (favorito() ? ' de favoritos' : ' a favoritos')"
      [title]="error() || (favorito() ? 'Quitar de favoritos' : 'Agregar a favoritos')"
      (click)="alternar($event)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4Z"/>
      </svg>
    </button>
  `,
  styles: `
    :host { display: inline-flex; }
    .corazon {
      width: 38px; height: 38px; padding: 7px; border-radius: 50%; border: 1px solid var(--divider);
      background: rgb(255 255 255 / .85); cursor: pointer; display: grid; place-items: center;
      box-shadow: 0 1px 3px rgb(0 0 0 / .12); transition: transform .15s;
    }
    .corazon:hover { transform: scale(1.08); }
    .corazon:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
    svg { width: 22px; height: 22px; fill: none; stroke: #b03a3a; stroke-width: 2; stroke-linejoin: round; }
    .activo svg { fill: #e0414b; stroke: #b02a33; }
    .latido { animation: latido .35s ease-out; }
    @keyframes latido { 0% { transform: scale(1); } 40% { transform: scale(1.3); } 100% { transform: scale(1); } }
  `,
})
export class BotonFavorito {
  private readonly favoritos = inject(TraerFavoritos);
  private readonly usuarios = inject(ValidarUsuario);
  private readonly router = inject(Router);

  readonly pokemonId = input.required<number>();
  readonly nombre = input.required<string>();

  protected readonly favorito = computed(() => this.favoritos.ids().has(this.pokemonId()));
  protected readonly latido = signal(false);
  protected readonly error = signal('');

  async alternar(evento: Event): Promise<void> {
    evento.stopPropagation();
    if (!this.usuarios.estaAutenticado()) {
      this.router.navigate(['/iniciar-sesion'], { queryParams: { volverA: this.router.url } });
      return;
    }
    this.latido.set(false);
    requestAnimationFrame(() => this.latido.set(true));
    const res = await this.favoritos.alternar(this.pokemonId());
    this.error.set(res.ok ? '' : res.error ?? '');
  }
}
