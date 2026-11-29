import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { TipoPokemon } from '../interfaces/pokemon';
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
    fixture.componentRef.setInput('tipos', ['Planta', 'Fuego'] as TipoPokemon[]);
    fixture.componentRef.setInput(
      'formulario',
      new FormGroup({
        tipos: new FormControl<TipoPokemon[]>([], { nonNullable: true }),
        minimo: new FormControl('', { nonNullable: true }),
        maximo: new FormControl('', { nonNullable: true }),
        soloDisponibles: new FormControl(false, { nonNullable: true }),
      })
    );
    fixture.componentRef.setInput('filtrosAbiertos', false);
    fixture.componentRef.setInput('cantidadFiltros', 0);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
