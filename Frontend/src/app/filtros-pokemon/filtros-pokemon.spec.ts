import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FiltrosPokemon } from './filtros-pokemon';

describe('FiltrosPokemon', () => {
  let component: FiltrosPokemon;
  let fixture: ComponentFixture<FiltrosPokemon>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FiltrosPokemon],
    }).compileComponents();

    fixture = TestBed.createComponent(FiltrosPokemon);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
