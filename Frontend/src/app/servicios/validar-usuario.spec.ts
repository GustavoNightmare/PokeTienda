import { TestBed } from '@angular/core/testing';
import { ValidarUsuario } from './validar-usuario';

describe('ValidarUsuario', () => {
  let service: ValidarUsuario;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ValidarUsuario);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
