import { computed, Service, signal } from '@angular/core';
import { DetalleCompra } from '../interfaces/compras';
import { PokemonAdquirido, Usuarios } from '../interfaces/usuarios';

interface UsuarioInterno extends Usuarios {
  contrasena: string;
}

const USUARIOS_DE_PRUEBA: UsuarioInterno[] = [
  {
    id: 1,
    usuario: 'ash',
    contrasena: 'pikachu123',
    nombre: 'Ash Ketchum',
    edad: 18,
    correo: 'ash@poketienda.edu',
    rol: 'cliente',
    creditos: 1500,
  },
  {
    id: 2,
    usuario: 'admin',
    contrasena: 'admin123',
    nombre: 'Prof. Oak',
    edad: 50,
    correo: 'admin@poketienda.edu',
    rol: 'admin',
    creditos: 5000,
  },
];

@Service()
export class ValidarUsuario {
  private readonly usuariosRegistrados = signal<UsuarioInterno[]>([...USUARIOS_DE_PRUEBA]);
  private readonly usuarioActualSignal = signal<Usuarios | null>(null);
  private readonly inventariosPorUsuario = signal<Record<number, PokemonAdquirido[]>>({
    1: [
      {
        pokemonId: 25,
        cantidad: 1,
        ultimaCompra: '2026-11-20',
      },
    ],
  });

  readonly usuarioActual = this.usuarioActualSignal.asReadonly();
  readonly estaAutenticado = computed(() => this.usuarioActualSignal() !== null);
  readonly esAdmin = computed(() => this.usuarioActualSignal()?.rol === 'admin');
  readonly inventarioActual = computed<PokemonAdquirido[]>(() => {
    const usuario = this.usuarioActualSignal();
    if (!usuario) return [];
    return this.inventariosPorUsuario()[usuario.id] ?? [];
  });

  iniciarSesion(usuario: string, contrasena: string): { ok: boolean; error?: string; usuario?: Usuarios } {
    const limpio = usuario.trim().toLowerCase();
    const encontrado = this.usuariosRegistrados().find(
      (u) => u.usuario.toLowerCase() === limpio && u.contrasena === contrasena
    );

    if (!encontrado) {
      return { ok: false, error: 'Usuario o contraseña incorrectos.' };
    }

    const perfil = this.limpiarPerfil(encontrado);
    this.usuarioActualSignal.set(perfil);
    return { ok: true, usuario: perfil };
  }

  registrar(datos: {
    usuario: string;
    contrasena: string;
    nombre: string;
    correo: string;
    edad: number;
  }): { ok: boolean; error?: string; usuario?: Usuarios } {
    const limpio = datos.usuario.trim().toLowerCase();
    const correoLimpio = datos.correo.trim().toLowerCase();

    if (this.usuariosRegistrados().some((u) => u.usuario.toLowerCase() === limpio)) {
      return { ok: false, error: 'Ese nombre de usuario ya está registrado.' };
    }
    if (this.usuariosRegistrados().some((u) => u.correo.toLowerCase() === correoLimpio)) {
      return { ok: false, error: 'Ese correo electrónico ya está en uso.' };
    }

    const nuevoId = Math.max(0, ...this.usuariosRegistrados().map((u) => u.id)) + 1;
    const nuevo: UsuarioInterno = {
      id: nuevoId,
      usuario: datos.usuario.trim(),
      contrasena: datos.contrasena,
      nombre: datos.nombre.trim(),
      correo: datos.correo.trim(),
      edad: datos.edad,
      rol: 'cliente',
      creditos: 1000, // Saldo inicial de demostración
    };

    this.usuariosRegistrados.update((lista) => [...lista, nuevo]);
    const perfil = this.limpiarPerfil(nuevo);
    this.usuarioActualSignal.set(perfil);
    return { ok: true, usuario: perfil };
  }

  cerrarSesion(): void {
    this.usuarioActualSignal.set(null);
  }

  descontarCreditos(monto: number): boolean {
    const actual = this.usuarioActualSignal();
    if (!actual || actual.creditos < monto) return false;

    const nuevoSaldo = actual.creditos - monto;
    this.usuarioActualSignal.set({ ...actual, creditos: nuevoSaldo });
    this.usuariosRegistrados.update((lista) =>
      lista.map((u) => (u.id === actual.id ? { ...u, creditos: nuevoSaldo } : u))
    );
    return true;
  }

  recargarCreditosDemo(monto: number): void {
    const actual = this.usuarioActualSignal();
    if (!actual || monto <= 0) return;

    const nuevoSaldo = actual.creditos + monto;
    this.usuarioActualSignal.set({ ...actual, creditos: nuevoSaldo });
    this.usuariosRegistrados.update((lista) =>
      lista.map((u) => (u.id === actual.id ? { ...u, creditos: nuevoSaldo } : u))
    );
  }

  agregarAlInventario(usuarioId: number, detalles: DetalleCompra[], fecha: string): void {
    this.inventariosPorUsuario.update((mapa) => {
      const actuales = [...(mapa[usuarioId] ?? [])];
      for (const detalle of detalles) {
        const idx = actuales.findIndex((p) => p.pokemonId === detalle.pokemonId);
        if (idx >= 0) {
          actuales[idx] = {
            ...actuales[idx],
            cantidad: actuales[idx].cantidad + detalle.cantidad,
            ultimaCompra: fecha,
          };
        } else {
          actuales.push({
            pokemonId: detalle.pokemonId,
            cantidad: detalle.cantidad,
            ultimaCompra: fecha,
          });
        }
      }
      return { ...mapa, [usuarioId]: actuales };
    });
  }

  private limpiarPerfil(u: UsuarioInterno): Usuarios {
    const { contrasena: _, ...perfil } = u;
    return { ...perfil };
  }
}
