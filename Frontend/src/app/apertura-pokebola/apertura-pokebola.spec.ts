import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { AperturaPokebola } from './apertura-pokebola';

describe('AperturaPokebola', () => {
  let fixture: ComponentFixture<AperturaPokebola>;
  let html: HTMLElement;
  let terminadas: number;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [AperturaPokebola] }).compileComponents();
    fixture = TestBed.createComponent(AperturaPokebola);
    fixture.componentRef.setInput('pokemons', [
      { nombre: 'Pikachu', sprite: '/a/25.gif', pixel: true, grito: null },
      { nombre: 'Squirtle', sprite: '/a/7.gif', pixel: true, grito: null },
    ]);
    terminadas = 0;
    fixture.componentInstance.terminar.subscribe(() => terminadas++);
    html = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('cae, tiembla, se abre y revela a los Pokémon comprados', async () => {
    const fase = () => html.querySelector('.velo')!.getAttribute('data-fase');
    expect(fase()).toBe('cae');
    await vi.advanceTimersByTimeAsync(700);
    expect(fase()).toBe('tiembla');
    await vi.advanceTimersByTimeAsync(1400);
    expect(fase()).toBe('abre');
    await vi.advanceTimersByTimeAsync(700);
    fixture.detectChanges();
    expect(fase()).toBe('revela');
    expect(html.querySelector('h2')?.textContent).toBe('¡Pikachu y Squirtle se unieron a tu equipo!');
    expect(html.querySelectorAll('.pokemons img')).toHaveLength(2);
  });

  it('se puede saltar con el botón o con Escape, y se cierra sola', async () => {
    html.querySelector<HTMLButtonElement>('.saltar')!.click();
    expect(terminadas).toBe(1);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(terminadas).toBe(2);
    await vi.advanceTimersByTimeAsync(9100);
    expect(terminadas).toBe(3);
  });

  it('es un diálogo accesible con título', () => {
    const velo = html.querySelector('.velo')!;
    expect(velo.getAttribute('role')).toBe('dialog');
    expect(velo.getAttribute('aria-modal')).toBe('true');
    expect(html.querySelector('#apertura-titulo')?.textContent).toBe('¡Pedido confirmado!');
  });
});
