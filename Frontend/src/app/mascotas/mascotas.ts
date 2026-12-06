import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { Pokemon } from '../interfaces/pokemon';
import { reproducirGrito, spriteOImagen } from '../servicios/multimedia';
import { ValidarUsuario } from '../servicios/validar-usuario';

type Estado = 'caminando' | 'quieto' | 'durmiendo' | 'arrastrando' | 'cayendo';

interface Mascota {
  id: number;
  nombre: string;
  sprite: string;
  grito: string | null;
  /** Posición horizontal en px desde la izquierda y altura sobre el borde inferior. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  ancho: number;
  alto: number;
  derecha: boolean;
  estado: Estado;
  cambiarEn: number;
  burbuja: string | null;
  burbujaHasta: number;
  apareciendo: boolean;
}

const GRAVEDAD = 1800;
/** Pantallas pequeñas: mascotas más pequeñas para no tapar el contenido. */
const escala = () => (innerWidth < 600 ? 1 : 1.6);
const VELOCIDAD = 55;
const CLAVE_VISIBLES = 'poketienda.mascotasVisibles';
const FRASES = ['¡{n}!', '♥', '¡Gracias por adoptarme!', '¿Vamos de compras?', '¡{n}, {n}!', '♪', '¡Hola, entrenador!'];

const azar = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Mascotas: los Pokémon que el usuario sacó de la Pokébola pasean por la parte inferior de la
 * pantalla. Se pueden arrastrar, y al hacer clic saltan y dicen su grito.
 */
@Component({
  selector: 'app-mascotas',
  styleUrl: './mascotas.css',
  templateUrl: './mascotas.html',
})
export class Mascotas {
  private readonly usuarios = inject(ValidarUsuario);
  private readonly movimientoReducido =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  readonly mascotas = signal<Mascota[]>([]);
  readonly visibles = signal(localStorage.getItem(CLAVE_VISIBLES) !== 'false');
  readonly hayMascotas = computed(() => this.usuarios.acompanantes().length > 0);

  private arrastre: { id: number; dx: number; dy: number; inicioX: number; inicioY: number; movio: boolean } | null = null;
  private ultimoTiempo = 0;
  private cuadro = 0;

  constructor() {
    // Sincroniza las mascotas en pantalla con los acompañantes del servidor.
    effect(() => {
      const acompanantes = this.usuarios.acompanantes();
      const actuales = new Map(untracked(this.mascotas).map((m) => [m.id, m]));
      this.mascotas.set(acompanantes.map((item) => actuales.get(item.pokemonId) ?? this.crear(item.pokemon)));
    });
    effect(() => localStorage.setItem(CLAVE_VISIBLES, String(this.visibles())));

    const animar = (t: number) => {
      this.paso(t);
      this.cuadro = requestAnimationFrame(animar);
    };
    this.cuadro = requestAnimationFrame(animar);
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.cuadro));
  }

  private crear(pokemon: Pokemon): Mascota {
    const ahora = performance.now();
    const { id, nombre } = pokemon;
    return {
      id, nombre, sprite: spriteOImagen(pokemon), grito: pokemon.grito ?? null,
      x: azar(40, Math.max(60, innerWidth - 140)), y: 0, vx: 0, vy: 0, ancho: 64, alto: 64,
      derecha: Math.random() < 0.5, estado: 'quieto', cambiarEn: ahora + azar(600, 1500),
      burbuja: `¡${nombre}!`, burbujaHasta: ahora + 2200, apareciendo: true,
    };
  }

  /** Avanza la simulación un cuadro: caminar, caer con gravedad y cambiar de estado al azar. */
  private paso(t: number): void {
    const dt = Math.min(0.05, (t - (this.ultimoTiempo || t)) / 1000);
    this.ultimoTiempo = t;
    if (!this.mascotas().length || !this.visibles()) return;

    this.mascotas.update((lista) => lista.map((m) => {
      const s = { ...m };
      if (s.apareciendo && t > s.burbujaHasta - 1600) s.apareciendo = false;
      if (s.burbuja && t > s.burbujaHasta) s.burbuja = null;
      if (s.estado === 'arrastrando') return s;

      if (s.y > 0 || s.vy > 0) {
        s.vy -= GRAVEDAD * dt;
        s.y = Math.max(0, s.y + s.vy * dt);
        if (s.y === 0) { s.vy = 0; if (s.estado === 'cayendo') { s.estado = 'quieto'; s.cambiarEn = t + azar(800, 2000); } }
      }

      if (!this.movimientoReducido && t > s.cambiarEn && s.estado !== 'cayendo') {
        if (s.estado === 'caminando') {
          s.estado = Math.random() < 0.15 ? 'durmiendo' : 'quieto';
          s.cambiarEn = t + (s.estado === 'durmiendo' ? azar(6000, 10000) : azar(1500, 4000));
        } else {
          s.estado = 'caminando';
          s.derecha = Math.random() < 0.5;
          s.cambiarEn = t + azar(2500, 6500);
        }
      }

      if (s.estado === 'caminando') {
        s.x += (s.derecha ? 1 : -1) * VELOCIDAD * dt;
        const max = innerWidth - s.ancho - 8;
        if (s.x < 8) { s.x = 8; s.derecha = true; }
        if (s.x > max) { s.x = max; s.derecha = false; }
      }
      return s;
    }));
  }

  private actualizar(id: number, cambios: (m: Mascota) => Partial<Mascota>): void {
    this.mascotas.update((lista) => lista.map((m) => (m.id === id ? { ...m, ...cambios(m) } : m)));
  }

  medir(id: number, img: HTMLImageElement): void {
    const tope = innerWidth < 600 ? 90 : 150;
    const ancho = Math.round(img.naturalWidth * escala());
    const alto = Math.round(img.naturalHeight * escala());
    this.actualizar(id, () => ({ ancho: Math.min(ancho, tope), alto: Math.min(alto, tope) }));
  }

  /** Clic o Enter: salta, dice algo y suena su grito. */
  interactuar(m: Mascota): void {
    const frase = FRASES[Math.floor(Math.random() * FRASES.length)].replaceAll('{n}', m.nombre);
    reproducirGrito(m.grito);
    this.actualizar(m.id, (actual) => ({
      vy: this.movimientoReducido ? 0 : 520, y: Math.max(actual.y, 0.1), estado: 'quieto',
      cambiarEn: performance.now() + azar(1500, 3000), burbuja: frase, burbujaHasta: performance.now() + 2200,
    }));
  }

  presionar(evento: PointerEvent, m: Mascota): void {
    if (evento.button !== 0) return;
    try {
      (evento.currentTarget as HTMLElement).setPointerCapture(evento.pointerId);
    } catch {
      // Algunos navegadores no permiten capturar el puntero; el arrastre sigue funcionando sin captura.
    }
    const izquierda = m.x;
    const arriba = innerHeight - m.y - m.alto;
    this.arrastre = {
      id: m.id, dx: evento.clientX - izquierda, dy: evento.clientY - arriba,
      inicioX: evento.clientX, inicioY: evento.clientY, movio: false,
    };
  }

  mover(evento: PointerEvent): void {
    const a = this.arrastre;
    if (!a) return;
    if (!a.movio && Math.hypot(evento.clientX - a.inicioX, evento.clientY - a.inicioY) < 5) return;
    a.movio = true;
    this.actualizar(a.id, (m) => ({
      estado: 'arrastrando', vy: 0,
      x: Math.min(Math.max(evento.clientX - a.dx, 0), innerWidth - m.ancho),
      y: Math.min(Math.max(innerHeight - (evento.clientY - a.dy) - m.alto, 0), innerHeight - m.alto),
    }));
  }

  soltar(m: Mascota): void {
    const a = this.arrastre;
    this.arrastre = null;
    if (!a) return;
    if (!a.movio) { this.interactuar(m); return; }
    this.actualizar(m.id, () => ({ estado: 'cayendo', burbuja: '¡Wiii!', burbujaHasta: performance.now() + 900 }));
  }

  alternarVisibles(): void {
    this.visibles.update((v) => !v);
  }
}
