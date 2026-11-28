export interface TrabajadorRequest {
  nombres: string;
  apellidos: string;
  dni: string;
  correo: string;
  empresa: string;
}

export interface TrabajadorResponse extends TrabajadorRequest {
  id: number;
  fechaRegistro: string;
}

export interface ApiError {
  fecha: string;
  estado: number;
  mensaje: string;
  errores?: Record<string, string>;
}