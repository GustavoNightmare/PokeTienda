import { proveerServidorFalso } from '../../testing/servidor-falso';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ResumenCompra } from './resumen-compra';

describe('ResumenCompra', () => {
  let component: ResumenCompra;
  let fixture: ComponentFixture<ResumenCompra>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResumenCompra],
      providers: [provideRouter([]), proveerServidorFalso()],
    }).compileComponents();

    fixture = TestBed.createComponent(ResumenCompra);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
