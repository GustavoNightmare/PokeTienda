import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ListaCarrito } from './lista-carrito';

describe('ListaCarrito', () => {
  let component: ListaCarrito;
  let fixture: ComponentFixture<ListaCarrito>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaCarrito],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ListaCarrito);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
