import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'catalogo' },
  { path: 'catalogo', title: 'Catálogo | PokeTienda', loadComponent: () => import('./lista-pokemons/lista-pokemons').then((m) => m.ListaPokemons) },
  { path: '**', redirectTo: 'catalogo' },
];
