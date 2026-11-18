import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InformacionPokemons } from './informacion-pokemons';

describe('InformacionPokemons', () => {
  let component: InformacionPokemons;
  let fixture: ComponentFixture<InformacionPokemons>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InformacionPokemons],
    }).compileComponents();

    fixture = TestBed.createComponent(InformacionPokemons);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
