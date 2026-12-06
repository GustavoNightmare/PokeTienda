import { proveerServidorFalso } from '../../testing/servidor-falso';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BarraNavegacion } from './barra-navegacion';
import { provideRouter } from '@angular/router';

describe('BarraNavegacion', () => {
  let component: BarraNavegacion;
  let fixture: ComponentFixture<BarraNavegacion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BarraNavegacion],
      providers: [provideRouter([]), proveerServidorFalso()],
    }).compileComponents();

    fixture = TestBed.createComponent(BarraNavegacion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
