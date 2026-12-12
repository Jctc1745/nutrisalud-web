import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, from, map, switchMap, throwError } from 'rxjs';
import { API_URL } from '../api.config';
import {
  ArchivoDescargado,
  ComparacionResponse,
  IndicadoresResponse
} from '../models/dashboard.model';
import { TipoEvaluacion } from '../models/historial.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  comparar(empresa: string, tipo: TipoEvaluacion, orden: 'asc' | 'desc'): Observable<ComparacionResponse> {
    const params = new HttpParams().set('empresa', empresa).set('tipo', tipo).set('orden', orden);
    return this.http.get<ComparacionResponse>(`${API_URL}/comparacion`, { params });
  }

  indicadores(empresa: string, desde: string, hasta: string): Observable<IndicadoresResponse> {
    return this.http.get<IndicadoresResponse>(`${API_URL}/indicadores`, {
      params: this.filtros(empresa, desde, hasta)
    });
  }

  descargarReporte(
    empresa: string,
    desde: string,
    hasta: string,
    formato: 'pdf' | 'excel'
  ): Observable<ArchivoDescargado> {
    const params = this.filtros(empresa, desde, hasta).set('formato', formato);
    return this.http
      .get(`${API_URL}/reportes/estadistico`, { params, observe: 'response', responseType: 'blob' })
      .pipe(
        map((resp) => ({
          blob: resp.body as Blob,
          nombre: this.nombreArchivo(resp.headers.get('Content-Disposition'), formato)
        })),
        catchError((e: HttpErrorResponse) => {
          // con responseType 'blob' el cuerpo del error llega como Blob: lo convertimos a JSON
          if (e.error instanceof Blob) {
            return from(e.error.text()).pipe(
              switchMap((texto) => {
                let cuerpo: unknown = null;
                try {
                  cuerpo = JSON.parse(texto);
                } catch {
                  // sin cuerpo JSON
                }
                return throwError(
                  () => new HttpErrorResponse({ error: cuerpo, status: e.status, statusText: e.statusText })
                );
              })
            );
          }
          return throwError(() => e);
        })
      );
  }

  private filtros(empresa: string, desde: string, hasta: string): HttpParams {
    let params = new HttpParams();
    if (empresa) params = params.set('empresa', empresa);
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);
    return params;
  }

  private nombreArchivo(cabecera: string | null, formato: 'pdf' | 'excel'): string {
    const m = cabecera ? /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cabecera) : null;
    return m ? decodeURIComponent(m[1]) : `reporte-estadistico.${formato === 'pdf' ? 'pdf' : 'xlsx'}`;
  }
}