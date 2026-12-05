import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import { EvolucionResponse } from '../models/evolucion.model';

@Injectable({ providedIn: 'root' })
export class EvolucionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/evolucion`;

  consultar(dni: string, desde?: string, hasta?: string): Observable<EvolucionResponse> {
    let params = new HttpParams().set('dni', dni.trim());
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);
    return this.http.get<EvolucionResponse>(this.url, { params });
  }
}