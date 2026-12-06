import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BarraNavegacion } from './barra-navegacion/barra-navegacion';
import { Mascotas } from './mascotas/mascotas';

@Component({
  imports: [RouterOutlet, BarraNavegacion, Mascotas],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
