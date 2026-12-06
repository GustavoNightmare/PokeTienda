import { ComponentFixture, TestBed } from '@angular/core/testing';
import { esperarRespuestas, proveerServidorFalso } from '../../testing/servidor-falso';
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
});
