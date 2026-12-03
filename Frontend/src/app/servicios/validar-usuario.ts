import { computed, Service, signal } from '@angular/core';
import { DetalleCompra } from '../interfaces/compras';
import { PokemonAdquirido, Usuarios } from '../interfaces/usuarios';
import { FormControl, Validators } from '@angular/forms';
import { NOMBRE_PERSONA, NOMBRE_USUARIO } from '../validaciones-formulario';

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

    if (!NOMBRE_USUARIO.test(datos.usuario)) {
      return { ok: false, error: 'El usuario debe tener entre 3 y 30 caracteres: letras sin tildes, números, punto, guion o guion bajo.' };
    }
    if (datos.nombre.length < 2 || datos.nombre.length > 100 || !NOMBRE_PERSONA.test(datos.nombre)) {
      return { ok: false, error: 'El nombre debe tener entre 2 y 100 caracteres y no puede contener números.' };
    }
    if (!Number.isInteger(datos.edad) || datos.edad < 0 || datos.edad > 120) {
      return { ok: false, error: 'La edad debe ser un número entero entre 0 y 120.' };
    }
    if (new FormControl(datos.correo, [Validators.required, Validators.email, Validators.maxLength(254)]).invalid) {
      return { ok: false, error: 'Ingresa un correo electrónico válido.' };
    }
    if (datos.contrasena.length < 8 || datos.contrasena.length > 128 || !/\S/.test(datos.contrasena)) {
      return { ok: false, error: 'La contraseña debe tener entre 8 y 128 caracteres y no puede contener solo espacios.' };
    }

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
