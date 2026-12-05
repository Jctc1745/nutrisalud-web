export type TipoEvaluacion = 'IMC' | 'SALTO';

export interface HistorialItem {
  tipo: TipoEvaluacion;
  evaluacionId: number;
  fecha: string;
  trabajadorId: number;
  trabajador: string;
  dni: string;
  empresa: string;
  imc: number | null;
  clasificacion: string | null;
  alturaSaltoCm: number | null;
  indicadorRendimientoW: number | null;
  resumen: string;
}

export interface HistorialFiltros {
  dni?: string;
  empresa?: string;
  tipo?: TipoEvaluacion | '';
  desde?: string;
  hasta?: string;
}