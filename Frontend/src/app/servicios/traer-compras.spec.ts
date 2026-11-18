import { TestBed } from '@angular/core/testing';
import { TraerCompras } from './traer-compras';

describe('TraerCompras', () => {
  let service: TraerCompras;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TraerCompras);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
