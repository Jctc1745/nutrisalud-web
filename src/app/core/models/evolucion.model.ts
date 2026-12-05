export interface PuntoImc {
  fecha: string;
  imc: number;
  clasificacion: string;
}

export interface PuntoSalto {
  fecha: string;
  alturaSaltoCm: number;
  indicadorRendimientoW: number;
}

export interface EvolucionResponse {
  trabajador: string;
  dni: string;
  empresa: string;
  imc: PuntoImc[];
  salto: PuntoSalto[];
}