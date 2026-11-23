import { Component } from '@angular/core';
import { FiltrosCatalogo } from '../interfaces/filtros-catalogo';
import { TipoPokemon } from '../interfaces/pokemon';


@Component({
  imports: [],
  selector: 'app-filtros-pokemon',
  styleUrl: './filtros-pokemon.css',
  templateUrl: './filtros-pokemon.html',
})
export class FiltrosPokemon implements FiltrosCatalogo {
  tipos: TipoPokemon[] = [];
  minimo: number = 0;
  maximo: number = 1000;
  soloDisponibles: boolean = false;
}
