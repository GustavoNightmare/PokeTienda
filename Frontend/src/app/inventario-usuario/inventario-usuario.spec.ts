import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { InventarioUsuario } from './inventario-usuario';
import { ValidarUsuario } from '../servicios/validar-usuario';

describe('InventarioUsuario', () => {
  let fixture: ComponentFixture<InventarioUsuario>;
  let usuarios: ValidarUsuario;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [InventarioUsuario], providers: [provideRouter([])] }).compileComponents();
    usuarios = TestBed.inject(ValidarUsuario);
    usuarios.iniciarSesion('ash', 'pikachu123');
    fixture = TestBed.createComponent(InventarioUsuario);
    await fixture.whenStable();
  });

  it('muestra los Pokémon adquiridos por el usuario', () => {
    expect(fixture.nativeElement.querySelector('.inv-card h2')?.textContent).toContain('Pikachu');
  });

  it('el botón demo suma 500 créditos', async () => {
    const antes = usuarios.usuarioActual()!.creditos;
    fixture.nativeElement.querySelector('.credits-box button').click();
    await fixture.whenStable();
    expect(usuarios.usuarioActual()!.creditos).toBe(antes + 500);
  });
});
