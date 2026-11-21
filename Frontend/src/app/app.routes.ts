import { Routes } from '@angular/router';
import { ListaPokemons } from './lista-pokemons/lista-pokemons';
import { ResumenCompra } from './resumen-compra/resumen-compra';
import { InicioSesion } from './inicio-sesion/inicio-sesion';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'catalogo' },
  { path: 'catalogo', title: 'Catálogo | PokeTienda',
    component: ListaPokemons
   },
     {
    path: "Carrito", title: 'Carrito | PokeTienda',
    component: ResumenCompra,
  },
  {
    path: "InicioSesion", title: 'Inicio de Sesión | PokeTienda',
    component: InicioSesion,
  },
  { path: '**', redirectTo: 'catalogo' },

];
