export type Rol = 'ADMIN' | 'EVALUADOR' | 'MEDICO';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  tipo: string;
  username: string;
  nombre: string;
  rol: Rol;
  expiraEnSegundos: number;
}

export interface Sesion {
  token: string;
  username: string;
  nombre: string;
  rol: Rol;
  expiraEn: number;
}