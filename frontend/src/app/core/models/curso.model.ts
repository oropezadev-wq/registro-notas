export interface Seccion {
  idSeccion: number;
  nombreSeccion: string;
  periodoAcademico: string;
  capacidadMaxima: number;
  estado: boolean;
}

export interface Curso {
  idCurso: number;
  seccion: Seccion;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
  fechaCreacion: string;
}
