import { proveerServidorFalso } from '../../testing/servidor-falso';
import { TestBed } from '@angular/core/testing';
import { TraerCarrito } from './traer-carrito';

describe('TraerCarrito', () => {
  let service: TraerCarrito;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [proveerServidorFalso()] });
    service = TestBed.inject(TraerCarrito);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
