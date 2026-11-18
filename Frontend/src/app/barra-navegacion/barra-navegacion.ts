import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-barra-navegacion',
  styleUrl: './barra-navegacion.css',
  templateUrl: './barra-navegacion.html',
})
export class BarraNavegacion {}
