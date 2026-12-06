import { DecimalPipe, DOCUMENT } from '@angular/common';
import { ChangeDetectorRef, Component, computed, ElementRef, inject, OnDestroy, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InsigniasTipo } from '../insignias-tipo/insignias-tipo';
import { BotonFavorito } from '../boton-favorito/boton-favorito';
import { Pokemon } from '../interfaces/pokemon';
import { fondoTipos } from '../servicios/multimedia';
import { TraerCarrito } from '../servicios/traer-carrito';
import { TraerPokemons } from '../servicios/traer-pokemons';

@Component({
  selector: 'app-ficha-pokemon',
  imports: [DecimalPipe, RouterLink, InsigniasTipo, BotonFavorito],
  templateUrl: './ficha-pokemon.html',
  styleUrl: './ficha-pokemon.css',
})
export class FichaPokemon implements OnDestroy {
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly documento = inject(DOCUMENT);
  private readonly detector = inject(ChangeDetectorRef);
  private readonly catalogo = inject(TraerPokemons);
  protected readonly carrito = inject(TraerCarrito);
  protected readonly fondo = fondoTipos;
  private readonly seleccionado = signal<number | null>(null);
  protected readonly pokemon = computed(() => this.catalogo.catalogo().find(p => p.id === this.seleccionado()));
  protected readonly cantidad = signal(1);
  protected readonly mensaje = signal<{ texto: string; error: boolean } | null>(null);
  protected readonly disponibles = computed(() => {
    const p = this.pokemon();
    return p ? Math.max(0, p.stock - this.carrito.cantidadDe(p.id)) : 0;
  });
  private desbordamiento: string | null = null;
  private disparador: HTMLElement | null = null;
  private pulsacionExterior = false;

  abrir(pokemon: Pokemon): void {
    this.disparador = this.documento.activeElement as HTMLElement | null;
    this.seleccionado.set(pokemon.id);
    this.cantidad.set(1);
    this.mensaje.set(null);
    this.detector.detectChanges();
    this.dialogo().nativeElement.showModal();
    this.desbordamiento = this.documento.body.style.overflow;
    this.documento.body.style.overflow = 'hidden';
  }

  protected cambiarCantidad(cambio: number): void {
    this.cantidad.update(valor => Math.max(1, Math.min(this.disponibles(), valor + cambio)));
  }

  protected agregar(): void {
    const p = this.pokemon();
    if (!p) return;
    const resultado = this.carrito.agregar(p, this.cantidad());
    this.mensaje.set({ texto: resultado.mensaje, error: !resultado.ok });
    this.cantidad.set(Math.max(1, Math.min(this.cantidad(), this.disponibles())));
  }

  cerrar(): void {
    this.dialogo().nativeElement.close();
    this.alCerrar();
  }

  protected alCerrar(): void {
    if (this.desbordamiento !== null) {
      this.documento.body.style.overflow = this.desbordamiento;
      this.desbordamiento = null;
      this.disparador?.focus();
    }
  }

  protected iniciarPulsacion(evento: PointerEvent): void {
    this.pulsacionExterior = evento.target === this.dialogo().nativeElement;
  }

  protected mantenerFoco(evento: KeyboardEvent): void {
    if (evento.key !== 'Tab') return;
    const controles = this.dialogo().nativeElement.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]');
    const primero = controles[0];
    const ultimo = controles[controles.length - 1];
    if (evento.shiftKey && this.documento.activeElement === primero) {
      evento.preventDefault();
      ultimo?.focus();
    } else if (!evento.shiftKey && this.documento.activeElement === ultimo) {
      evento.preventDefault();
      primero?.focus();
    }
  }

  protected pulsarFondo(evento: MouseEvent): void {
    if (this.pulsacionExterior && evento.target === this.dialogo().nativeElement) this.cerrar();
    this.pulsacionExterior = false;
  }

  ngOnDestroy(): void {
    this.alCerrar();
  }
}
