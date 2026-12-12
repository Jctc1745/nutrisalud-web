import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import {
  ImcCorreccionRequest,
  ImcRequest,
  ImcResponse,
  NotificacionResponse,
  SaltoCorreccionRequest,
  SaltoRequest,
  SaltoResponse
} from '../models/evaluacion.model';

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

  corregirImc(id: number, body: ImcCorreccionRequest): Observable<ImcResponse> {
    return this.http.put<ImcResponse>(`${this.url}/imc/${id}`, body);
  }

  corregirSalto(id: number, body: SaltoCorreccionRequest): Observable<SaltoResponse> {
    return this.http.put<SaltoResponse>(`${this.url}/salto/${id}`, body);
  }

  anularImc(id: number): Observable<void> {
    return this.http.post<void>(`${this.url}/imc/${id}/anular`, {});
  }

  anularSalto(id: number): Observable<void> {
    return this.http.post<void>(`${this.url}/salto/${id}/anular`, {});
  }

  reenviarImc(id: number): Observable<NotificacionResponse> {
    return this.http.post<NotificacionResponse>(`${this.url}/imc/${id}/reenviar`, {});
  }

  reenviarSalto(id: number): Observable<NotificacionResponse> {
    return this.http.post<NotificacionResponse>(`${this.url}/salto/${id}/reenviar`, {});
  }
}