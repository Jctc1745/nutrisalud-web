import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from './models/trabajador.model';

export interface ErrorUi {
  global: string;
  campos: Record<string, string>;
}

export function leerError(e: HttpErrorResponse): ErrorUi {
  const api = e.error as ApiError | null;
  if (e.status === 0) {
    return { global: 'No se pudo conectar con el servidor. Verifica que el backend este en ejecucion.', campos: {} };
  }
  if (e.status === 400 && api?.errores) {
    return { global: 'Revisa los datos ingresados.', campos: api.errores };
  }
  return { global: api?.mensaje ?? 'Ocurrio un error inesperado.', campos: {} };
}