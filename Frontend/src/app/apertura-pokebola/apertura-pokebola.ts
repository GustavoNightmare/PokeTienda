import { Component, computed, DestroyRef, ElementRef, inject, input, OnInit, output, signal, viewChild } from '@angular/core';
import { reproducirGrito } from '../servicios/multimedia';

export interface PokemonRevelado {
  nombre: string;
  sprite: string;
  pixel: boolean;
  grito?: string | null;
}

type Fase = 'cae' | 'tiembla' | 'abre' | 'revela';

/** Animación al confirmar una compra: la Pokébola cae, tiembla tres veces, se abre y salen los Pokémon. */
@Component({
  selector: 'app-apertura-pokebola',
  templateUrl: './apertura-pokebola.html',
  styleUrl: './apertura-pokebola.css',
  host: { '(document:keydown.escape)': 'terminar.emit()' },
})
export class AperturaPokebola implements OnInit {
  readonly pokemons = input.required<PokemonRevelado[]>();
  readonly terminar = output<void>();

  private readonly boton = viewChild<ElementRef<HTMLButtonElement>>('continuar');
  private readonly temporizadores: ReturnType<typeof setTimeout>[] = [];
  readonly fase = signal<Fase>('cae');
  /** Se muestran hasta 3 para que la escena no se sature. */
  readonly visibles = computed(() => this.pokemons().slice(0, 3));
  readonly mensaje = computed(() => {
    const lista = this.pokemons();
    if (lista.length === 1) return `¡${lista[0].nombre} se unió a tu equipo!`;
    if (lista.length === 2) return `¡${lista[0].nombre} y ${lista[1].nombre} se unieron a tu equipo!`;
    return `¡${lista[0].nombre} y ${lista.length - 1} Pokémon más se unieron a tu equipo!`;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.temporizadores.forEach(clearTimeout));
  }

  ngOnInit(): void {
    const reducido = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducido) {
      this.revelar();
      return;
    }
    this.programar(650, () => this.fase.set('tiembla'));
    this.programar(2050, () => {
      this.fase.set('abre');
      reproducirGrito(this.pokemons()[0]?.grito, 0.45);
    });
    this.programar(2700, () => this.revelar());
    this.programar(9000, () => this.terminar.emit());
  }

  private revelar(): void {
    this.fase.set('revela');
    setTimeout(() => this.boton()?.nativeElement.focus());
  }

  private programar(ms: number, accion: () => void): void {
    this.temporizadores.push(setTimeout(accion, ms));
  }
}
