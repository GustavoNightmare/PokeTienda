import { Routes } from '@angular/router';
import { AdminPanel } from './admin-panel/admin-panel';
import { adminGuard } from './guards/admin-guard';
import { authGuard } from './guards/auth-guard';
import { HistorialPedidos } from './historial-pedidos/historial-pedidos';
import { InformacionPokemons } from './informacion-pokemons/informacion-pokemons';
import { InicioSesion } from './inicio-sesion/inicio-sesion';
import { InventarioUsuario } from './inventario-usuario/inventario-usuario';
import { ListaPokemons } from './lista-pokemons/lista-pokemons';
import { RegistrarUsuario } from './registrar-usuario/registrar-usuario';
import { ResumenCompra } from './resumen-compra/resumen-compra';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'catalogo' },
  { path: 'catalogo', title: 'Catálogo | PokeTienda', component: ListaPokemons },
  { path: 'catalogo/:id', title: 'Detalle de Pokémon | PokeTienda', component: InformacionPokemons },
  { path: 'carrito', title: 'Carrito | PokeTienda', component: ResumenCompra },
  { path: 'iniciar-sesion', title: 'Inicio de Sesión | PokeTienda', component: InicioSesion },
  { path: 'registro', title: 'Registro | PokeTienda', component: RegistrarUsuario },
  { path: 'inventario', title: 'Mi inventario | PokeTienda', component: InventarioUsuario, canActivate: [authGuard] },
  { path: 'pedidos', title: 'Mis pedidos | PokeTienda', component: HistorialPedidos, canActivate: [authGuard] },
  { path: 'admin', title: 'Administración | PokeTienda', component: AdminPanel, canActivate: [adminGuard] },
  { path: '**', redirectTo: 'catalogo' },
];
