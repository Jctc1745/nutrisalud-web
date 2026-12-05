import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import { HistorialFiltros, HistorialItem } from '../models/historial.model';

@Injectable({ providedIn: 'root' })
export class HistorialService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/historial`;

  consultar(filtros: HistorialFiltros): Observable<HistorialItem[]> {
    let params = new HttpParams();
    if (filtros.dni?.trim()) params = params.set('dni', filtros.dni.trim());
    if (filtros.empresa?.trim()) params = params.set('empresa', filtros.empresa.trim());
    if (filtros.tipo) params = params.set('tipo', filtros.tipo);
    if (filtros.desde) params = params.set('desde', filtros.desde);
    if (filtros.hasta) params = params.set('hasta', filtros.hasta);
    return this.http.get<HistorialItem[]>(this.url, { params });
  }
}