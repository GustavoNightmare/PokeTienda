import { TestBed } from '@angular/core/testing';
import { TraerCarrito } from './traer-carrito';

describe('TraerCarrito', () => {
  let service: TraerCarrito;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TraerCarrito);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
