import { ComponentFixture, TestBed } from '@angular/core/testing';
import { esperarRespuestas, proveerServidorFalso, servidor } from '../../testing/servidor-falso';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { Mascotas } from './mascotas';

describe('Mascotas', () => {
  let fixture: ComponentFixture<Mascotas>;
  let usuarios: ValidarUsuario;
  let html: HTMLElement;
  const listo = async () => { await esperarRespuestas(); await fixture.whenStable(); };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Mascotas], providers: [proveerServidorFalso()] }).compileComponents();
    usuarios = TestBed.inject(ValidarUsuario);
    await usuarios.iniciarSesion('ash', 'pikachu123');
    fixture = TestBed.createComponent(Mascotas);
    html = fixture.nativeElement;
    await listo();
  });

  it('no dibuja nada si no hay acompañantes', () => {
    expect(html.querySelector('.mascota')).toBeNull();
    expect(html.querySelector('.pokebola-toggle')).toBeNull();
  });

  it('al sacar un Pokémon de la Pokébola aparece paseando con su sprite animado', async () => {
    expect((await usuarios.cambiarAcompanante(25, true)).ok).toBe(true);
    await listo();
    const mascota = html.querySelector<HTMLButtonElement>('.mascota')!;
    expect(mascota.getAttribute('aria-label')).toContain('Pikachu');
    expect(mascota.querySelector('img')!.getAttribute('src')).toBe('/images/pokemon/animados/25.gif');
    expect(mascota.querySelector('.burbuja')?.textContent).toContain('¡Pikachu!');
  });

  it('con el teclado salta y dice algo', async () => {
    await usuarios.cambiarAcompanante(25, true);
    await listo();
    const mascota = html.querySelector<HTMLButtonElement>('.mascota')!;
    mascota.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(fixture.componentInstance.mascotas()[0].vy).toBeGreaterThan(0);
    expect(fixture.componentInstance.mascotas()[0].burbuja).toBeTruthy();
  });

  it('se pueden ocultar y la preferencia se guarda', async () => {
    await usuarios.cambiarAcompanante(25, true);
    await listo();
    html.querySelector<HTMLButtonElement>('.pokebola-toggle')!.click();
    await fixture.whenStable();
    expect(html.querySelector('.mascota')).toBeNull();
    expect(localStorage.getItem('poketienda.mascotasVisibles')).toBe('false');
  });

  it('al guardar el Pokémon o cerrar sesión desaparece', async () => {
    await usuarios.cambiarAcompanante(25, true);
    await listo();
    await usuarios.cambiarAcompanante(25, false);
    await listo();
    expect(html.querySelector('.mascota')).toBeNull();
    await usuarios.cambiarAcompanante(25, true);
    usuarios.cerrarSesion();
    await listo();
    expect(html.querySelector('.mascota')).toBeNull();
  });

  it('no permite sacar un Pokémon que no compraste', async () => {
    const res = await usuarios.cambiarAcompanante(94, true);
    expect(res).toEqual({ ok: false, error: 'Ese Pokémon no está en tu inventario.' });
  });

  /** Simula varios cuadros de animación (la simulación no depende del reloj real). */
  function avanzar(segundos: number) {
    const componente = fixture.componentInstance;
    let t = performance.now();
    for (let i = 0; i < segundos * 60; i++) componente.paso((t += 1000 / 60));
  }

  it('al hacer clic en una zona libre caminan hacia ese punto', async () => {
    await usuarios.cambiarAcompanante(25, true);
    await listo();
    const componente = fixture.componentInstance;
    componente.mascotas.update((l) => l.map((m) => ({ ...m, x: 20, estado: 'quieto', cambiarEn: Infinity })));
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 400, clientY: 300 }));
    await fixture.whenStable();
    expect(componente.mascotas()[0].estado).toBe('siguiendo');
    expect(componente.mascotas()[0].derecha).toBe(true);
    expect(html.querySelector('.marca')).not.toBeNull();
    avanzar(2.5); // ~350 px a 190 px/s ≈ 1.9 s; el globo de llegada dura 1.4 s
    const m = componente.mascotas()[0];
    expect(m.estado).toBe('quieto');
    expect(Math.abs(m.x + m.ancho / 2 - 400)).toBeLessThan(2);
    expect(m.burbuja).toBeTruthy();
  });

  it('un clic sobre un botón o enlace no las llama', async () => {
    await usuarios.cambiarAcompanante(25, true);
    await listo();
    const boton = document.createElement('button');
    document.body.appendChild(boton);
    boton.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 400, clientY: 300 }));
    expect(fixture.componentInstance.mascotas()[0].estado).not.toBe('siguiendo');
    boton.remove();
  });

  it('sin créditos se ponen tristes y con una recarga se alegran', async () => {
    await usuarios.cambiarAcompanante(25, true);
    await listo();
    expect(fixture.componentInstance.animo()).toBe('normal');

    servidor.usuarios[0].creditos = 0;
    await usuarios.refrescarPerfil();
    await listo();
    expect(fixture.componentInstance.animo()).toBe('triste');
    expect(html.querySelector('.corral')!.getAttribute('data-animo')).toBe('triste');
    expect(html.querySelector('.nube')).not.toBeNull();
    expect(html.querySelector('.mascota')!.getAttribute('aria-label')).toContain('triste: no tienes créditos');
    expect(fixture.componentInstance.mascotas()[0].burbuja).toContain('sin créditos');

    servidor.usuarios[0].creditos = 500;
    await usuarios.refrescarPerfil();
    await listo();
    expect(fixture.componentInstance.animo()).toBe('feliz');
    expect(html.querySelector('.corazones')).not.toBeNull();
    expect(fixture.componentInstance.mascotas()[0].burbuja).toBe('¡Créditos! ♥');
  });

  it('con poco saldo se preocupan', async () => {
    servidor.usuarios[0].creditos = 120;
    await usuarios.refrescarPerfil();
    await usuarios.cambiarAcompanante(25, true);
    await listo();
    // Pasado el momento "feliz" del cambio de saldo, queda el ánimo según el saldo.
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 60_000);
    fixture.componentInstance.paso(performance.now());
    await fixture.whenStable();
    expect(fixture.componentInstance.animo()).toBe('preocupado');
    expect(html.querySelector('.gota')).not.toBeNull();
    vi.restoreAllMocks();
  });
});
