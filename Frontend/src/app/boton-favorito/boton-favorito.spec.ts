import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { esperarRespuestas, proveerServidorFalso, servidor } from '../../testing/servidor-falso';
import { TraerFavoritos } from '../servicios/traer-favoritos';
import { ValidarUsuario } from '../servicios/validar-usuario';
import { BotonFavorito } from './boton-favorito';

@Component({ imports: [BotonFavorito], template: '<app-boton-favorito [pokemonId]="25" nombre="Pikachu" />' })
class Anfitrion {}

describe('BotonFavorito', () => {
  let fixture: ComponentFixture<Anfitrion>;
  const boton = () => fixture.nativeElement.querySelector('button') as HTMLButtonElement;
  const listo = async () => { await esperarRespuestas(); await fixture.whenStable(); };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Anfitrion], providers: [provideRouter([]), proveerServidorFalso()] }).compileComponents();
    fixture = TestBed.createComponent(Anfitrion);
    await listo();
  });

  it('sin sesión lleva al login', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    boton().click();
    expect(navegar).toHaveBeenCalledWith(['/iniciar-sesion'], { queryParams: { volverA: '/' } });
  });

  it('con sesión marca y desmarca en el servidor', async () => {
    await TestBed.inject(ValidarUsuario).iniciarSesion('ash', 'pikachu123');
    await listo();
    expect(boton().getAttribute('aria-pressed')).toBe('false');
    expect(boton().getAttribute('aria-label')).toBe('Agregar a Pikachu a favoritos');
    boton().click();
    await listo();
    expect(boton().getAttribute('aria-pressed')).toBe('true');
    expect(servidor.favoritos).toEqual([{ usuarioId: 1, pokemonId: 25 }]);
    boton().click();
    await listo();
    expect(servidor.favoritos).toEqual([]);
  });

  it('se cargan al iniciar sesión y se borran al cerrarla', async () => {
    servidor.favoritos.push({ usuarioId: 1, pokemonId: 25 });
    const usuarios = TestBed.inject(ValidarUsuario);
    await usuarios.iniciarSesion('ash', 'pikachu123');
    await listo();
    expect(TestBed.inject(TraerFavoritos).cantidad()).toBe(1);
    expect(boton().getAttribute('aria-pressed')).toBe('true');
    usuarios.cerrarSesion();
    await listo();
    expect(boton().getAttribute('aria-pressed')).toBe('false');
  });
});
