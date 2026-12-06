import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { PokemonAdquirido, RespuestaSesion, Usuarios } from '../interfaces/usuarios';
import { API_URL, CLAVE_TOKEN, mensajeDeError, Resultado } from './api';

export interface DatosRegistro {
  usuario: string;
  contrasena: string;
  nombre: string;
  correo: string;
  edad: number;
}

/** Sesión del usuario: login/registro contra la API, token JWT y perfil con saldo. */
@Service()
export class ValidarUsuario {
  private readonly http = inject(HttpClient);
  private readonly usuarioActualSignal = signal<Usuarios | null>(null);
  private readonly inventarioSignal = signal<PokemonAdquirido[]>([]);

  readonly usuarioActual = this.usuarioActualSignal.asReadonly();
  readonly estaAutenticado = computed(() => this.usuarioActualSignal() !== null);
  readonly esAdmin = computed(() => this.usuarioActualSignal()?.rol === 'admin');
  readonly inventarioActual = this.inventarioSignal.asReadonly();
  /** Pokémon que el usuario sacó de la Pokébola: los dibuja el componente Mascotas. */
  readonly acompanantes = computed(() => this.inventarioSignal().filter((item) => item.acompanante));
  readonly maxAcompanantes = 3;

  /** Se ejecuta al arrancar la app: si hay un token guardado, recupera el perfil. */
  async restaurarSesion(): Promise<void> {
    if (!localStorage.getItem(CLAVE_TOKEN)) return;
    try {
      await this.refrescarPerfil();
      void this.cargarInventario();
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) this.cerrarSesion();
    }
  }

  async iniciarSesion(usuario: string, contrasena: string): Promise<Resultado & { usuario?: Usuarios }> {
    try {
      const respuesta = await firstValueFrom(
        this.http.post<RespuestaSesion>(`${API_URL}/auth/login`, { usuario: usuario.trim(), contrasena })
      );
      this.guardarSesion(respuesta);
      return { ok: true, usuario: respuesta.usuario };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo iniciar sesión.') };
    }
  }

  async registrar(datos: DatosRegistro): Promise<Resultado & { usuario?: Usuarios }> {
    try {
      const respuesta = await firstValueFrom(
        this.http.post<RespuestaSesion>(`${API_URL}/auth/registro`, {
          ...datos,
          usuario: datos.usuario.trim(),
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
        })
      );
      this.guardarSesion(respuesta);
      return { ok: true, usuario: respuesta.usuario };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo completar el registro.') };
    }
  }

  cerrarSesion(): void {
    localStorage.removeItem(CLAVE_TOKEN);
    this.usuarioActualSignal.set(null);
    this.inventarioSignal.set([]);
  }

  /** Vuelve a leer el perfil (por ejemplo, el saldo después de comprar). */
  async refrescarPerfil(): Promise<void> {
    const perfil = await firstValueFrom(this.http.get<Usuarios>(`${API_URL}/auth/perfil`));
    this.usuarioActualSignal.set(perfil);
  }

  async cargarInventario(): Promise<Resultado> {
    const token = localStorage.getItem(CLAVE_TOKEN);
    try {
      const inventario = await firstValueFrom(this.http.get<PokemonAdquirido[]>(`${API_URL}/inventario`));
      // Si la sesión cambió mientras llegaba la respuesta, no se mezcla el inventario de otra cuenta.
      if (localStorage.getItem(CLAVE_TOKEN) === token) this.inventarioSignal.set(inventario);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo cargar tu inventario.') };
    }
  }

  /** Saca un Pokémon de la Pokébola (mascota) o lo guarda. El servidor valida propiedad y máximo. */
  async cambiarAcompanante(pokemonId: number, activo: boolean): Promise<Resultado> {
    try {
      const item = await firstValueFrom(
        this.http.put<PokemonAdquirido>(`${API_URL}/inventario/${pokemonId}/acompanante`, { activo })
      );
      this.inventarioSignal.update((lista) => lista.map((i) => (i.pokemonId === pokemonId ? item : i)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo cambiar tu acompañante.') };
    }
  }

  private guardarSesion(respuesta: RespuestaSesion): void {
    localStorage.setItem(CLAVE_TOKEN, respuesta.token);
    this.usuarioActualSignal.set(respuesta.usuario);
    void this.cargarInventario();
  }
}
