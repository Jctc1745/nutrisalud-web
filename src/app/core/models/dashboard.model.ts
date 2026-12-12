import { TipoEvaluacion } from './historial.model';

export interface ComparacionItem {
  trabajador: string;
  dni: string;
  fecha: string;
  valor: number;
  detalle: string;
  riesgo: boolean;
}

export interface ComparacionResponse {
  empresa: string;
  tipo: TipoEvaluacion;
  totalTrabajadores: number;
  items: ComparacionItem[];
}

export interface ConteoClasificacion {
  clasificacion: string;
  cantidad: number;
  porcentaje: number;
}

export interface IndicadoresResponse {
  empresa: string;
  trabajadoresEvaluados: number;
  trabajadoresConImc: number;
  trabajadoresConSalto: number;
  promedioImc: number | null;
  promedioAlturaSaltoCm: number | null;
  promedioPotenciaW: number | null;
  distribucionImc: ConteoClasificacion[];
}

export interface ArchivoDescargado {
  blob: Blob;
  nombre: string;
}