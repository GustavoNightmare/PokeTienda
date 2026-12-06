import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { Pokemon } from '../interfaces/pokemon';
import { reproducirGrito, spriteOImagen } from '../servicios/multimedia';
import { ValidarUsuario } from '../servicios/validar-usuario';

type Estado = 'caminando' | 'quieto' | 'durmiendo' | 'arrastrando' | 'cayendo' | 'siguiendo';
/** Ánimo según el saldo: sin créditos se ponen tristes; tras comprar o recibir créditos, felices. */
export type Animo = 'normal' | 'feliz' | 'preocupado' | 'triste';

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
  objetivoX: number | null;
}

const GRAVEDAD = 1800;
/** Pantallas pequeñas: mascotas más pequeñas para no tapar el contenido. */
const escala = () => (innerWidth < 600 ? 1 : 1.6);
const VELOCIDAD = 55;
const VELOCIDAD_SEGUIR = 190;
const SALDO_BAJO = 300;
const CLAVE_VISIBLES = 'poketienda.mascotasVisibles';
const FRASES: Record<Animo, string[]> = {
  normal: ['¡{n}!', '♥', '¡Gracias por adoptarme!', '¿Vamos de compras?', '¡{n}, {n}!', '♪', '¡Hola, entrenador!'],
  feliz: ['¡Yupi! ♥', '¡{n}! ♥♥', '¡Qué buen día!', '♪♪♪', '¡Somos un gran equipo!'],
  preocupado: ['Ahorremos un poco…', 'Quedan pocos créditos…', '¿Seguro que compramos?', '{n}…'],
  triste: ['Snif… sin créditos', 'Tengo hambre…', '¿Y los créditos?', '{n}… ☁'],
};
const LLEGADA = ['¡Aquí estoy!', '¿Me llamabas?', '♪', '¡{n}!'];
/** Elementos sobre los que un clic NO llama a las mascotas (para no estorbar al usar la tienda). */
const INTERACTIVOS = 'a, button, input, select, textarea, label, summary, details, dialog, [role="button"], [role="tab"], [contenteditable]';

const azar = (min: number, max: number) => min + Math.random() * (max - min);
const elegir = <T>(lista: T[]) => lista[Math.floor(Math.random() * lista.length)];

/**
 * Mascotas: los Pokémon que el usuario sacó de la Pokébola pasean por la parte inferior de la
 * pantalla. Se pueden arrastrar, y al hacer clic saltan y dicen su grito.
 */
@Component({
  selector: 'app-mascotas',
  styleUrl: './mascotas.css',
  templateUrl: './mascotas.html',
  host: { '(document:click)': 'alClicEnPantalla($event)' },
})
export class Mascotas {
  private readonly usuarios = inject(ValidarUsuario);
  private readonly movimientoReducido =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  readonly mascotas = signal<Mascota[]>([]);
  readonly visibles = signal(localStorage.getItem(CLAVE_VISIBLES) !== 'false');
  readonly hayMascotas = computed(() => this.usuarios.acompanantes().length > 0);
  /** Marca donde se hizo clic para llamarlas (onda que se desvanece). */
  readonly marca = signal<{ x: number; y: number; n: number } | null>(null);
  private readonly felizHasta = signal(0);
  private readonly ahora = signal(performance.now());
  readonly animo = computed<Animo>(() => {
    const creditos = this.usuarios.usuarioActual()?.creditos ?? 0;
    if (creditos === 0) return 'triste';
    if (this.ahora() < this.felizHasta()) return 'feliz';
    return creditos < SALDO_BAJO ? 'preocupado' : 'normal';
  });
  readonly descripcionAnimo = computed(() => ({
    normal: '', feliz: ' (feliz)', preocupado: ' (preocupado: quedan pocos créditos)', triste: ' (triste: no tienes créditos)',
  })[this.animo()]);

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

    // Reaccionan a los cambios de saldo del mismo usuario: compra o recarga → felices; saldo 0 → tristes.
    let anterior: { id: number; creditos: number } | null = null;
    effect(() => {
      const usuario = this.usuarios.usuarioActual();
      const previo = anterior;
      anterior = usuario ? { id: usuario.id, creditos: usuario.creditos } : null;
      if (!usuario || !previo || previo.id !== usuario.id || previo.creditos === usuario.creditos) return;
      untracked(() => {
        if (usuario.creditos === 0) this.decirATodas('Nos quedamos sin créditos… ☁', 3200);
        else {
          this.felizHasta.set(performance.now() + 5000);
          this.decirATodas(usuario.creditos > previo.creditos ? '¡Créditos! ♥' : '¡Gracias por la compra! ♥', 2600);
        }
      });
    });

    const animar = (t: number) => {
      this.paso(t);
      this.cuadro = requestAnimationFrame(animar);
    };
    this.cuadro = requestAnimationFrame(animar);
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.cuadro));
  }

  private decirATodas(texto: string, ms: number): void {
    const hasta = performance.now() + ms;
    this.mascotas.update((lista) => lista.map((m) => ({ ...m, burbuja: texto, burbujaHasta: hasta, vy: this.animo() === 'triste' ? 0 : 380, y: Math.max(m.y, 0.1) })));
  }

  /** Clic en una zona libre de la página: las mascotas caminan hacia ese punto. */
  alClicEnPantalla(evento: MouseEvent): void {
    if (!this.visibles() || !this.mascotas().length || evento.defaultPrevented) return;
    const objetivo = evento.target as Element | null;
    if (objetivo?.closest?.(INTERACTIVOS) || objetivo?.closest?.('.mascota')) return;
    const n = this.mascotas().length;
    this.marca.set({ x: evento.clientX, y: evento.clientY, n: (this.marca()?.n ?? 0) + 1 });
    this.mascotas.update((lista) => lista.map((m, i) => {
      if (m.estado === 'arrastrando') return m;
      // Se reparten alrededor del punto para no quedar unas encima de otras.
      const destino = Math.min(Math.max(evento.clientX - m.ancho / 2 + (i - (n - 1) / 2) * 56, 8), innerWidth - m.ancho - 8);
      return { ...m, estado: 'siguiendo' as Estado, objetivoX: destino, derecha: destino > m.x, burbuja: null };
    }));
  }

  private crear(pokemon: Pokemon): Mascota {
    const ahora = performance.now();
    const { id, nombre } = pokemon;
    return {
      id, nombre, sprite: spriteOImagen(pokemon), grito: pokemon.grito ?? null,
      x: azar(40, Math.max(60, innerWidth - 140)), y: 0, vx: 0, vy: 0, ancho: 64, alto: 64,
      derecha: Math.random() < 0.5, estado: 'quieto', cambiarEn: ahora + azar(600, 1500),
      burbuja: `¡${nombre}!`, burbujaHasta: ahora + 2200, apareciendo: true, objetivoX: null,
    };
  }

  /** Avanza la simulación un cuadro: caminar, seguir el clic, caer con gravedad y cambiar de estado al azar. */
  paso(t: number): void {
    const dt = Math.min(0.05, (t - (this.ultimoTiempo || t)) / 1000);
    this.ultimoTiempo = t;
    if (!this.mascotas().length || !this.visibles()) return;
    if (t - this.ahora() > 250) this.ahora.set(t); // el ánimo "feliz" caduca solo
    const animo = this.animo();
    const ritmo = animo === 'triste' ? 0.45 : animo === 'feliz' ? 1.35 : 1;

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

      if (s.estado === 'siguiendo' && s.objetivoX !== null) {
        const dx = s.objetivoX - s.x;
        const avance = VELOCIDAD_SEGUIR * Math.max(ritmo, 0.7) * dt;
        if (Math.abs(dx) <= avance || this.movimientoReducido) {
          s.x = s.objetivoX;
          s.objetivoX = null;
          s.estado = 'quieto';
          s.cambiarEn = t + azar(2500, 4000);
          s.burbuja = elegir(LLEGADA).replaceAll('{n}', s.nombre);
          s.burbujaHasta = t + 1400;
        } else {
          s.x += Math.sign(dx) * avance;
          s.derecha = dx > 0;
        }
        return s;
      }

      if (!this.movimientoReducido && t > s.cambiarEn && s.estado !== 'cayendo') {
        if (s.estado === 'caminando') {
          s.estado = Math.random() < (animo === 'triste' ? 0.4 : 0.15) ? 'durmiendo' : 'quieto';
          s.cambiarEn = t + (s.estado === 'durmiendo' ? azar(6000, 10000) : azar(1500, 4000));
        } else {
          s.estado = 'caminando';
          s.derecha = Math.random() < 0.5;
          s.cambiarEn = t + azar(2500, 6500);
        }
      }

      if (s.estado === 'caminando') {
        s.x += (s.derecha ? 1 : -1) * VELOCIDAD * ritmo * dt;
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
    const animo = this.animo();
    const frase = elegir(FRASES[animo]).replaceAll('{n}', m.nombre);
    reproducirGrito(m.grito);
    this.actualizar(m.id, (actual) => ({
      vy: this.movimientoReducido ? 0 : animo === 'triste' ? 200 : 520, y: Math.max(actual.y, 0.1), estado: 'quieto',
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
