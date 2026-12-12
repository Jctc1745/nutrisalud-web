import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../api.config';
import { LoginRequest, LoginResponse, Rol, Sesion } from '../models/auth.model';

const CLAVE = 'nutrisalud.sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly _sesion = signal<Sesion | null>(this.leer());

  readonly autenticado = computed(() => this._sesion() !== null);
  readonly rol = computed(() => this._sesion()?.rol ?? null);
  readonly username = computed(() => this._sesion()?.username ?? '');
  readonly nombre = computed(() => this._sesion()?.nombre ?? '');

  login(body: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/auth/login`, body).pipe(
      tap((r) =>
        this.guardar({
          token: r.token,
          username: r.username,
          nombre: r.nombre,
          rol: r.rol,
          expiraEn: Date.now() + r.expiraEnSegundos * 1000
        })
      )
    );
  }

  cerrarSesion(): void {
    this._sesion.set(null);
    try {
      localStorage.removeItem(CLAVE);
    } catch {
      // sin almacenamiento disponible
    }
  }

  token(): string | null {
    return this._sesion()?.token ?? null;
  }

  estaAutenticado(): boolean {
    const s = this._sesion();
    if (s && s.expiraEn < Date.now()) {
      this.cerrarSesion();
      return false;
    }
    return s !== null;
  }

  tieneRol(...roles: Rol[]): boolean {
    const r = this.rol();
    return r !== null && roles.includes(r);
  }

  rutaInicio(): string {
    if (!this.estaAutenticado()) return '/login';
    return this.rol() === 'MEDICO' ? '/historial' : '/trabajadores';
  }

  private guardar(s: Sesion): void {
    this._sesion.set(s);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(s));
    } catch {
      // sin almacenamiento disponible
    }
  }

  private leer(): Sesion | null {
    try {
      const crudo = localStorage.getItem(CLAVE);
      if (!crudo) return null;
      const s = JSON.parse(crudo) as Sesion;
      if (s.expiraEn < Date.now()) {
        localStorage.removeItem(CLAVE);
        return null;
      }
      return s;
    } catch {
      return null;
    }
  }
}