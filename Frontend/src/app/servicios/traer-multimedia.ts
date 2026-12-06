import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL, mensajeDeError, Resultado } from './api';

export interface ArchivoSubido {
  url: string;
  tipo: 'imagen' | 'audio';
  formato: string;
  bytes: number;
}

/** Sube sprites, imágenes y gritos al backend (POST /api/multimedia, solo administrador). */
@Service()
export class TraerMultimedia {
  private readonly http = inject(HttpClient);

  async subir(archivo: File): Promise<Resultado & { archivo?: ArchivoSubido }> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    try {
      return { ok: true, archivo: await firstValueFrom(this.http.post<ArchivoSubido>(`${API_URL}/multimedia`, datos)) };
    } catch (error) {
      return { ok: false, error: mensajeDeError(error, 'No se pudo subir el archivo.') };
    }
  }
}
