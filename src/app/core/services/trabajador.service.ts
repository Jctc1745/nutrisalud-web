import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import { TrabajadorRequest, TrabajadorResponse } from '../models/trabajador.model';

@Injectable({ providedIn: 'root' })
export class TrabajadorService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/trabajadores`;

  registrar(body: TrabajadorRequest): Observable<TrabajadorResponse> {
    return this.http.post<TrabajadorResponse>(this.url, body);
  }

  listar(): Observable<TrabajadorResponse[]> {
    return this.http.get<TrabajadorResponse[]>(this.url);
  }

  buscarPorDni(dni: string): Observable<TrabajadorResponse> {
    return this.http.get<TrabajadorResponse>(`${this.url}/dni/${dni}`);
  }

  modificar(id: number, body: TrabajadorRequest): Observable<TrabajadorResponse> {
    return this.http.put<TrabajadorResponse>(`${this.url}/${id}`, body);
  }

  empresas(): Observable<string[]> {
    return this.http.get<string[]>(`${this.url}/empresas`);
  }
}