import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import { ImcRequest, ImcResponse, SaltoRequest, SaltoResponse } from '../models/evaluacion.model';

@Injectable({ providedIn: 'root' })
export class EvaluacionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/evaluaciones`;

  registrarImc(body: ImcRequest): Observable<ImcResponse> {
    return this.http.post<ImcResponse>(`${this.url}/imc`, body);
  }

  registrarSalto(body: SaltoRequest): Observable<SaltoResponse> {
    return this.http.post<SaltoResponse>(`${this.url}/salto`, body);
  }
}