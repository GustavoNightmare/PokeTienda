import { Component, input, output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TipoPokemon } from '../interfaces/pokemon';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-filtros-pokemon',
  styleUrl: './filtros-pokemon.css',
  templateUrl: './filtros-pokemon.html',
})
export class FiltrosPokemon {
  readonly tipos = input.required<TipoPokemon[]>();
  readonly formulario = input.required<FormGroup>();
  readonly filtrosAbiertos = input.required<boolean>();
  readonly cantidadFiltros = input.required<number>();
  readonly sesionIniciada = input(false);

  readonly toggleAbiertos = output<void>();
  readonly tipoCambiado = output<{ tipo: TipoPokemon; seleccionado: boolean }>();
  readonly aplicar = output<void>();
  readonly limpiar = output<void>();
}
