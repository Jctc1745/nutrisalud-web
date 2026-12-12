import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import {
  UsuarioActualizacionRequest,
  UsuarioRequest,
  UsuarioResponse
} from '../models/usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/usuarios`;

  listar(): Observable<UsuarioResponse[]> {
    return this.http.get<UsuarioResponse[]>(this.url);
  }

  crear(body: UsuarioRequest): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>(this.url, body);
  }

  actualizar(id: number, body: UsuarioActualizacionRequest): Observable<UsuarioResponse> {
    return this.http.put<UsuarioResponse>(`${this.url}/${id}`, body);
  }

  desactivar(id: number): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>(`${this.url}/${id}/desactivar`, {});
  }

  activar(id: number): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>(`${this.url}/${id}/activar`, {});
  }
}