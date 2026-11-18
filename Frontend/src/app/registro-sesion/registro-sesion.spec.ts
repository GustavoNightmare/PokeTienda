import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegistroSesion } from './registro-sesion';

describe('RegistroSesion', () => {
  let component: RegistroSesion;
  let fixture: ComponentFixture<RegistroSesion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistroSesion],
    }).compileComponents();

    fixture = TestBed.createComponent(RegistroSesion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
