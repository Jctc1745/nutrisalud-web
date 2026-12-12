import { Rol } from './auth.model';

export interface UsuarioRequest {
  username: string;
  password: string;
  nombreCompleto: string;
  rol: Rol;
}

export interface UsuarioActualizacionRequest {
  nombreCompleto: string;
  rol: Rol;
  password: string;
}

export interface UsuarioResponse {
  id: number;
  username: string;
  nombreCompleto: string;
  rol: Rol;
  activo: boolean;
  fechaCreacion: string;
}