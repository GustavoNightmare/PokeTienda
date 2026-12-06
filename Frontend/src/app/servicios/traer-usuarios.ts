import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Usuarios } from '../interfaces/usuarios';
import { API_URL, mensajeDeError, Resultado } from './api';
import { ValidarUsuario } from './validar-usuario';

/** Gestión de usuarios para el administrador (/api/usuarios). */
@Service()
export class TraerUsuarios {
  private readonly http = inject(HttpClient);
  private readonly sesion = inject(ValidarUsuario);
  private readonly usuariosSignal = signal<Usuarios[]>([]);

  readonly usuarios = this.usuariosSignal.asReadonly();

  async cargar(): Promise<Resultado> {
    try {
      this.usuariosSignal.set(await firstValueFrom(this.http.get<Usuarios[]>(`${API_URL}/usuarios`)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudieron cargar los usuarios.') };
    }
  }

  /** El saldo solo lo modifica el servidor; el cliente nunca puede recargarse a sí mismo. */
  async abonarCreditos(usuarioId: number, cantidad: number): Promise<Resultado> {
    try {
      const actualizado = await firstValueFrom(
        this.http.post<Usuarios>(`${API_URL}/usuarios/${usuarioId}/creditos`, { cantidad })
      );
      this.usuariosSignal.update((lista) => lista.map((u) => (u.id === usuarioId ? actualizado : u)));
      if (this.sesion.usuarioActual()?.id === usuarioId) await this.sesion.refrescarPerfil();
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudieron abonar los créditos.') };
    }
  }
}
