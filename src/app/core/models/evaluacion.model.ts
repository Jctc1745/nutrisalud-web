export interface ImcRequest {
  trabajadorId: number;
  pesoKg: number;
  tallaM: number;
}

export interface ImcResponse {
  id: number;
  trabajadorId: number;
  trabajador: string;
  dni: string;
  pesoKg: number;
  tallaM: number;
  imc: number;
  clasificacion: string;
  fechaEvaluacion: string;
}

export interface SaltoRequest {
  trabajadorId: number;
  pesoKg: number;
  alcancePieCm: number;
  alcanceSaltoCm: number;
}

export interface SaltoResponse {
  id: number;
  trabajadorId: number;
  trabajador: string;
  dni: string;
  pesoKg: number;
  alcancePieCm: number;
  alcanceSaltoCm: number;
  alturaSaltoCm: number;
  indicadorRendimientoW: number;
  fechaEvaluacion: string;
}

export interface ImcCorreccionRequest {
  pesoKg: number;
  tallaM: number;
}

export interface SaltoCorreccionRequest {
  pesoKg: number;
  alcancePieCm: number;
  alcanceSaltoCm: number;
}

export interface NotificacionResponse {
  estado: 'ENVIADO' | 'FALLIDO';
  destinatario: string;
  fechaEnvio: string;
  mensajeError: string | null;
}