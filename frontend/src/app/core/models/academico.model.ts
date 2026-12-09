import { Curso, Seccion } from './curso.model';

/** Datos del usuario que vienen dentro de un alumno o un docente. */
export interface UsuarioBasico {
  idUsuario: number;
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  estado: boolean;
}

export interface Alumno {
  idAlumno: number;
  usuario: UsuarioBasico;
  dniApoderado: string | null;
  telefono: string | null;
  fechaNacimiento: string | null;
}

export interface Docente {
  idDocente: number;
  usuario: UsuarioBasico;
  especialidad: string | null;
  gradoAcademico: string | null;
  telefono: string | null;
}

export interface Matricula {
  idMatricula: number;
  alumno: Alumno;
  seccion: Seccion;
  fechaMatricula: string;
  estado: boolean;
}

export interface AsignacionCurso {
  idAsignacion: number;
  docente: Docente;
  curso: Curso;
  estado: boolean;
  fechaAsignacion: string;
}

export interface NotaCurso {
  idNota: number;
  curso: Curso;
  alumno: Alumno;
  nombreEvaluacion: string;
  calificacion: number;
  ponderacion: number;
  /** Columna fija de la nota: 1, 2 o 3. */
  numeroEvaluacion: number;
  fechaRegistro: string;
}

/** Lo que se envía al crear o editar (las relaciones van solo con su id). */
export interface SeccionRequest {
  nombreSeccion: string;
  periodoAcademico: string;
  capacidadMaxima: number;
  estado: boolean;
}

export interface CursoRequest {
  nombre: string;
  descripcion: string | null;
  seccion: { idSeccion: number };
  estado: boolean;
}

export interface MatriculaRequest {
  alumno?: { idAlumno: number };
  seccion?: { idSeccion: number };
  fechaMatricula?: string;
  estado?: boolean;
}

export interface AsignacionRequest {
  docente: { idDocente: number };
  curso: { idCurso: number };
  estado: boolean;
}

export interface NotaRequest {
  idCurso: number;
  idAlumno: number;
  nombreEvaluacion: string;
  calificacion: number;
  ponderacion: number;
  numeroEvaluacion: number;
}
