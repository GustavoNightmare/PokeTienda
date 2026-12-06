/**
 * Backend falso SOLO para pruebas unitarias (no se incluye en la aplicación).
 * Imita los endpoints de la API FastAPI con datos en memoria para que los specs
 * no dependan de un servidor real. Las reglas reales se prueban en Backend/tests.
 */
import {
  HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors,
} from '@angular/common/http';
import { EnvironmentProviders } from '@angular/core';
import { of, throwError } from 'rxjs';
import { authInterceptor } from '../app/interceptores/auth-interceptor';
import { Compras, EstadoPedido } from '../app/interfaces/compras';
import { Pokemon } from '../app/interfaces/pokemon';
import { Usuarios } from '../app/interfaces/usuarios';

const COLORES: Record<string, string> = {
  Normal: '#A8A77A', Fuego: '#EE8130', Agua: '#6390F0', Planta: '#7AC74C', 'Eléctrico': '#F7D02C', Veneno: '#A33EA1', Fantasma: '#735797',
};

const POKEMONS: Pokemon[] = [
  [25, 'Pikachu', ['Eléctrico'], 350, 12], [1, 'Bulbasaur', ['Planta', 'Veneno'], 300, 8],
  [4, 'Charmander', ['Fuego'], 320, 5], [7, 'Squirtle', ['Agua'], 300, 9],
  [94, 'Gengar', ['Fantasma', 'Veneno'], 650, 0], [133, 'Eevee', ['Normal'], 400, 6],
  [2, 'Ivysaur', ['Planta', 'Veneno'], 450, 7], [3, 'Venusaur', ['Planta', 'Veneno'], 800, 3],
  [5, 'Charmeleon', ['Fuego'], 480, 6], [37, 'Vulpix', ['Fuego'], 380, 8],
  [54, 'Psyduck', ['Agua'], 280, 10], [60, 'Poliwag', ['Agua'], 250, 9],
  [26, 'Raichu', ['Eléctrico'], 550, 4], [92, 'Gastly', ['Fantasma', 'Veneno'], 330, 7],
  [52, 'Meowth', ['Normal'], 270, 11], [143, 'Snorlax', ['Normal'], 700, 2],
].map(([id, nombre, tipos, precio, stock]) => ({
  id: id as number, nombre: nombre as string, tipos: tipos as string[], precio: precio as number, stock: stock as number,
  ilustracion: (nombre as string).toLowerCase(), imagen: `/images/pokemon/${id}.png`,
  descripcion: `Descripción de ${nombre}.`, activo: true,
  spriteFrente: `/images/pokemon/animados/${id}.gif`, spriteEspalda: `/images/pokemon/animados/espalda/${id}.gif`,
  spriteShiny: `/images/pokemon/animados/shiny/${id}.gif`, grito: `/sonidos/gritos/${id}.ogg`,
  colores: (tipos as string[]).map((t) => COLORES[t] ?? '#A8A77A'),
}));

interface UsuarioFalso extends Usuarios { contrasena: string }

function pedidoInicial(id: number, usuario: UsuarioFalso, fecha: string, estado: EstadoPedido, pokemonId: number, cantidad: number): Compras {
  const p = POKEMONS.find((x) => x.id === pokemonId)!;
  return {
    id, codigo: `PED-${id}`, usuarioId: usuario.id, nombreCliente: usuario.nombre, usuarioCliente: usuario.usuario,
    fecha, fechaHora: `${fecha}T10:00:00-05:00`, estado,
    datosEntrega: { nombreDestinatario: usuario.nombre, telefono: '3001234567', ciudad: 'Pueblo Paleta', direccion: 'Calle Principal #10', notas: null },
    detalles: [{ pokemonId, nombre: p.nombre, imagen: p.imagen, precioUnitario: p.precio, cantidad, subtotal: p.precio * cantidad }],
    total: p.precio * cantidad,
  };
}

function datosIniciales() {
  const usuarios: UsuarioFalso[] = [
    { id: 1, usuario: 'ash', contrasena: 'pikachu123', nombre: 'Ash Ketchum', edad: 18, correo: 'ash@poketienda.edu', rol: 'cliente', creditos: 1500 },
    { id: 2, usuario: 'admin', contrasena: 'admin123', nombre: 'Prof. Oak', edad: 50, correo: 'admin@poketienda.edu', rol: 'admin', creditos: 5000 },
    { id: 3, usuario: 'misty', contrasena: 'misty1234', nombre: 'Misty Waterflower', edad: 17, correo: 'misty@poketienda.edu', rol: 'cliente', creditos: 900 },
  ];
  return {
    pokemons: POKEMONS.map((p) => ({ ...p, tipos: [...p.tipos] })),
    categorias: ['Normal', 'Fuego', 'Agua', 'Planta', 'Eléctrico', 'Veneno', 'Fantasma'].map((nombre, i) => ({ id: i + 1, nombre, color: COLORES[nombre] })),
    usuarios,
    pedidos: [
      pedidoInicial(1001, usuarios[0], '2026-11-20', 'Entregado', 25, 1),
      pedidoInicial(1002, usuarios[2], '2026-11-24', 'En preparación', 7, 2),
    ],
    claves: new Map<string, number>(),
    favoritos: [] as { usuarioId: number; pokemonId: number }[],
    inventario: [{ usuarioId: 1, pokemonId: 25, cantidad: 1, ultimaCompra: '2026-11-20', acompanante: false }],
    /** Si es true, la próxima compra se registra pero la respuesta "se pierde" (error de red). */
    perderSiguienteRespuesta: false,
    ultimoRangoReporte: 0,
  };
}

/** Estado del servidor falso de la prueba actual (para preparar escenarios). */
export let servidor = datosIniciales();

class ErrorApi {
  constructor(readonly status: number, readonly detail: string) {}
}

const perfil = ({ contrasena: _, ...u }: UsuarioFalso): Usuarios => ({ ...u });
const copia = <T>(valor: T): T => structuredClone(valor);

function manejar(req: HttpRequest<unknown>): { status: number; body: unknown } {
  const s = servidor;
  const [, recurso, id, accion] = req.url.replace(/^\/api/, '').split('/');
  const cuerpo = (req.body ?? {}) as Record<string, any>;
  const token = req.headers.get('Authorization')?.replace('Bearer token-', '');
  const usuario = s.usuarios.find((u) => String(u.id) === token);
  const requiereSesion = () => { if (!usuario) throw new ErrorApi(401, 'Debes iniciar sesión.'); return usuario; };
  const requiereAdmin = () => { if (requiereSesion().rol !== 'admin') throw new ErrorApi(403, 'No tienes permisos.'); };
  const buscarPokemon = (pid: number) => {
    const p = s.pokemons.find((x) => x.id === pid);
    if (!p) throw new ErrorApi(404, `El Pokémon #${pid} no existe.`);
    return p;
  };
  const sesion = (u: UsuarioFalso) => ({ token: `token-${u.id}`, tipo: 'bearer', usuario: perfil(u) });

  switch (`${req.method} ${recurso}${id ? '/:' : ''}${accion ? '/' + accion : ''}`) {
    case 'POST auth/:': {
      if (id === 'login') {
        const u = s.usuarios.find((x) => x.usuario === String(cuerpo['usuario']).toLowerCase() && x.contrasena === cuerpo['contrasena']);
        if (!u) throw new ErrorApi(401, 'Usuario o contraseña incorrectos.');
        return { status: 200, body: sesion(u) };
      }
      if (s.usuarios.some((x) => x.usuario.toLowerCase() === String(cuerpo['usuario']).toLowerCase())) {
        throw new ErrorApi(409, 'Ese nombre de usuario ya está registrado.');
      }
      const nuevo: UsuarioFalso = { id: s.usuarios.length + 1, usuario: cuerpo['usuario'], contrasena: cuerpo['contrasena'],
        nombre: cuerpo['nombre'], edad: cuerpo['edad'], correo: cuerpo['correo'], rol: 'cliente', creditos: 1000 };
      s.usuarios.push(nuevo);
      return { status: 201, body: sesion(nuevo) };
    }
    case 'GET auth/:':
      return { status: 200, body: perfil(requiereSesion()) };
    case 'GET pokemons': {
      const todos = req.params.get('incluirInactivos') === 'true';
      if (todos) requiereAdmin();
      return { status: 200, body: s.pokemons.filter((p) => todos || p.activo) };
    }
    case 'GET pokemons/:': {
      const p = buscarPokemon(Number(id));
      if (!p.activo && usuario?.rol !== 'admin') throw new ErrorApi(404, 'No disponible.');
      return { status: 200, body: p };
    }
    case 'POST pokemons': {
      requiereAdmin();
      if (s.pokemons.some((p) => p.id === cuerpo['id'])) throw new ErrorApi(409, `Ya existe un Pokémon con el número #${cuerpo['id']}.`);
      const nuevo = { ...(cuerpo as Pokemon) };
      nuevo.ilustracion ??= 'generica';
      nuevo.activo = true;
      s.pokemons.push(nuevo);
      return { status: 201, body: nuevo };
    }
    case 'PUT pokemons/:': {
      requiereAdmin();
      const p = buscarPokemon(Number(id));
      Object.assign(p, cuerpo, { ilustracion: cuerpo['ilustracion'] ?? p.ilustracion });
      return { status: 200, body: p };
    }
    case 'PATCH pokemons/:/stock': {
      requiereAdmin();
      const p = buscarPokemon(Number(id));
      if (p.stock + cuerpo['delta'] < 0) throw new ErrorApi(409, 'El stock no puede quedar negativo.');
      p.stock += cuerpo['delta'];
      return { status: 200, body: p };
    }
    case 'PATCH pokemons/:/estado': {
      requiereAdmin();
      const p = buscarPokemon(Number(id));
      p.activo = cuerpo['activo'];
      return { status: 200, body: p };
    }
    case 'DELETE pokemons/:': {
      requiereAdmin();
      const pid = Number(id);
      if (s.pedidos.some((p) => p.detalles.some((d) => d.pokemonId === pid))) throw new ErrorApi(409, 'Tiene historial.');
      s.pokemons = s.pokemons.filter((p) => p.id !== pid);
      return { status: 204, body: null };
    }
    case 'GET categorias':
      return { status: 200, body: s.categorias.map((c) => ({ ...c, cantidadPokemons: s.pokemons.filter((p) => p.activo && p.tipos.includes(c.nombre)).length })) };
    case 'POST categorias': {
      requiereAdmin();
      const nueva = { id: s.categorias.length + 1, nombre: cuerpo['nombre'], color: cuerpo['color'] ?? '#A8A77A' };
      s.categorias.push(nueva);
      return { status: 201, body: { ...nueva, cantidadPokemons: 0 } };
    }
    case 'POST pedidos': {
      const u = requiereSesion();
      const clave = `${u.id}:${cuerpo['claveIdempotencia']}`;
      const repetido = s.claves.get(clave);
      if (repetido) return { status: 200, body: s.pedidos.find((p) => p.id === repetido) };
      const lineas = (cuerpo['items'] as { pokemonId: number; cantidad: number }[]).map((i) => {
        const p = buscarPokemon(i.pokemonId);
        if (!p.activo || p.stock < i.cantidad) throw new ErrorApi(409, `No hay suficiente stock de ${p.nombre} (disponible: ${p.stock}).`);
        return { p, cantidad: i.cantidad };
      });
      const total = lineas.reduce((acc, l) => acc + l.p.precio * l.cantidad, 0);
      if (u.creditos < total) throw new ErrorApi(409, `Saldo insuficiente. Necesitas ${total} créditos y tienes ${u.creditos}.`);
      u.creditos -= total;
      const pedido: Compras = {
        id: 1001 + s.pedidos.length, codigo: `PED-${1001 + s.pedidos.length}`, usuarioId: u.id, nombreCliente: u.nombre,
        usuarioCliente: u.usuario, fecha: '2026-12-06', fechaHora: '2026-12-06T10:00:00-05:00', estado: 'Confirmado',
        datosEntrega: cuerpo['datosEntrega'], total,
        detalles: lineas.map(({ p, cantidad }) => ({ pokemonId: p.id, nombre: p.nombre, imagen: p.imagen, precioUnitario: p.precio, cantidad, subtotal: p.precio * cantidad })),
      };
      for (const { p, cantidad } of lineas) {
        p.stock -= cantidad;
        const item = s.inventario.find((i) => i.usuarioId === u.id && i.pokemonId === p.id);
        if (item) item.cantidad += cantidad;
        else s.inventario.push({ usuarioId: u.id, pokemonId: p.id, cantidad, ultimaCompra: pedido.fecha, acompanante: false });
      }
      s.pedidos.unshift(pedido);
      s.claves.set(clave, pedido.id);
      if (s.perderSiguienteRespuesta) {
        s.perderSiguienteRespuesta = false;
        throw new ErrorApi(0, '');
      }
      return { status: 201, body: pedido };
    }
    case 'GET pedidos/:': {
      const u = requiereSesion();
      if (id === 'mios') return { status: 200, body: s.pedidos.filter((p) => p.usuarioId === u.id) };
      throw new ErrorApi(404, 'No implementado en el servidor falso.');
    }
    case 'GET pedidos':
      requiereAdmin();
      return { status: 200, body: s.pedidos };
    case 'PATCH pedidos/:/estado': {
      requiereAdmin();
      const pedido = s.pedidos.find((p) => p.id === Number(id));
      if (!pedido) throw new ErrorApi(404, 'El pedido no existe.');
      pedido.estado = cuerpo['estado'];
      return { status: 200, body: pedido };
    }
    case 'GET inventario': {
      const u = requiereSesion();
      return { status: 200, body: s.inventario.filter((i) => i.usuarioId === u.id).map((i) => ({ ...i, pokemon: buscarPokemon(i.pokemonId) })) };
    }
    case 'PUT inventario/:/acompanante': {
      const u = requiereSesion();
      const item = s.inventario.find((i) => i.usuarioId === u.id && i.pokemonId === Number(id));
      if (!item) throw new ErrorApi(404, 'Ese Pokémon no está en tu inventario.');
      const fuera = s.inventario.filter((i) => i.usuarioId === u.id && i.acompanante).length;
      if (cuerpo['activo'] && !item.acompanante && fuera >= 3) throw new ErrorApi(409, 'Ya tienes 3 Pokémon fuera de la Pokébola.');
      item.acompanante = cuerpo['activo'];
      return { status: 200, body: { ...item, pokemon: buscarPokemon(item.pokemonId) } };
    }
    case 'GET favoritos': {
      const u = requiereSesion();
      return { status: 200, body: s.favoritos.filter((f) => f.usuarioId === u.id).map((f) => buscarPokemon(f.pokemonId)) };
    }
    case 'PUT favoritos/:': {
      const u = requiereSesion();
      buscarPokemon(Number(id));
      if (!s.favoritos.some((f) => f.usuarioId === u.id && f.pokemonId === Number(id))) s.favoritos.push({ usuarioId: u.id, pokemonId: Number(id) });
      return { status: 204, body: null };
    }
    case 'DELETE favoritos/:': {
      const u = requiereSesion();
      s.favoritos = s.favoritos.filter((f) => !(f.usuarioId === u.id && f.pokemonId === Number(id)));
      return { status: 204, body: null };
    }
    case 'GET reportes/:': {
      requiereAdmin();
      const dias = Number(req.params.get('dias') ?? 30);
      s.ultimoRangoReporte = dias;
      const porDia = Array.from({ length: dias }, (_, i) => {
        const fecha = new Date(Date.UTC(2026, 11, 6 - (dias - 1 - i))).toISOString().slice(0, 10);
        const ingresos = i === dias - 1 ? 650 : i === dias - 2 ? 600 : 0;
        return { fecha, ingresos, pedidos: ingresos ? 1 : 0, unidades: ingresos ? 2 : 0 };
      });
      return { status: 200, body: {
        desde: porDia[0].fecha, hasta: porDia[dias - 1].fecha, dias,
        resumen: { ingresos: 1250, pedidos: 3, unidades: 4, clientes: 2, ticketPromedio: 416, ingresosPeriodoAnterior: 1000, variacionIngresos: 25 },
        porDia,
        topPokemons: [{ pokemonId: 25, nombre: 'Pikachu', imagen: '/images/pokemon/25.png', spriteFrente: '/images/pokemon/animados/25.gif', unidades: 3, ingresos: 1050 }],
        porTipo: [{ tipo: 'Eléctrico', color: '#F7D02C', unidades: 3, ingresos: 1050 }, { tipo: 'Agua', color: '#6390F0', unidades: 1, ingresos: 200 }],
        porEstado: [{ estado: 'Confirmado', pedidos: 2 }, { estado: 'Entregado', pedidos: 1 }],
        stockBajo: [{ pokemonId: 94, nombre: 'Gengar', stock: 0 }],
      } };
    }
    case 'POST multimedia': {
      requiereAdmin();
      const archivo = (req.body as FormData).get('archivo') as File;
      const audio = archivo.type.startsWith('audio');
      return { status: 201, body: { url: `/api/media/falso.${audio ? 'ogg' : 'gif'}`, tipo: audio ? 'audio' : 'imagen', formato: audio ? 'ogg' : 'gif', bytes: archivo.size } };
    }
    case 'GET usuarios':
      requiereAdmin();
      return { status: 200, body: s.usuarios.map(perfil) };
    case 'POST usuarios/:/creditos': {
      requiereAdmin();
      const u = s.usuarios.find((x) => x.id === Number(id))!;
      u.creditos += cuerpo['cantidad'];
      return { status: 200, body: perfil(u) };
    }
  }
  throw new ErrorApi(404, `Ruta no simulada: ${req.method} ${req.url}`);
}

const servidorFalso: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);
  try {
    const { status, body } = manejar(req);
    return of(new HttpResponse({ status, body: copia(body), url: req.url }));
  } catch (error) {
    if (!(error instanceof ErrorApi)) throw error;
    return throwError(() => new HttpErrorResponse({
      status: error.status, error: error.status ? { detail: error.detail } : null, url: req.url,
    }));
  }
};

/** Proveedor para TestBed: HttpClient + interceptor de sesión real + backend falso con datos nuevos. */
export function proveerServidorFalso(): EnvironmentProviders {
  localStorage.clear();
  servidor = datosIniciales();
  return provideHttpClient(withInterceptors([authInterceptor, servidorFalso]));
}

/** Deja correr las promesas pendientes (las respuestas del servidor falso son síncronas). */
export async function esperarRespuestas(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
}
