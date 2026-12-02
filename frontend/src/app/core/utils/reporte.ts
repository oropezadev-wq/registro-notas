import { Curso } from '../models/curso.model';
import { AsignacionCurso, Matricula, NotaCurso } from '../models/academico.model';
import { NOTA_APROBATORIA, agruparPor, promedioPonderado } from './promedio';

/**
 * Reporte de rendimiento por curso y por sección.
 * Cada alumno matriculado tiene un promedio ponderado en cada curso de su sección;
 * el promedio del curso o de la sección es el promedio simple de esos promedios.
 */

export interface ReporteCurso {
  curso: Curso;
  docente: string | null;
  matriculados: number;
  evaluados: number;
  sinNotas: number;
  aprobados: number;
  desaprobados: number;
  promedio: number | null;
  /** % de aprobados sobre los evaluados (null si nadie tiene notas). */
  porcentajeAprobados: number | null;
}

export interface ReporteSeccion {
  idSeccion: number;
  nombre: string;
  periodo: string;
  cursos: ReporteCurso[];
  matriculados: number;
  evaluados: number;
  aprobados: number;
  desaprobados: number;
  promedio: number | null;
  porcentajeAprobados: number | null;
}

export interface DatosReporte {
  cursos: readonly Curso[];
  matriculas: readonly Matricula[];
  asignaciones: readonly AsignacionCurso[];
  notas: readonly NotaCurso[];
}

/** Promedio simple redondeado a 2 decimales, o null si la lista está vacía. */
export function promedioSimple(valores: readonly number[]): number | null {
  if (valores.length === 0) {
    return null;
  }
  return Math.round((valores.reduce((s, v) => s + v, 0) / valores.length) * 100) / 100;
}

/** % entero de una parte sobre un total, o null si el total es 0. */
export function porcentaje(parte: number, total: number): number | null {
  return total === 0 ? null : Math.round((parte / total) * 100);
}

/** Arma el reporte de un curso: solo cuentan los alumnos con matrícula activa en su sección. */
export function reportarCurso(curso: Curso, datos: DatosReporte): ReporteCurso {
  const alumnos = datos.matriculas
    .filter(m => m.estado && m.seccion.idSeccion === curso.seccion.idSeccion)
    .map(m => m.alumno.idAlumno);
  const notasPorAlumno = agruparPor(datos.notas.filter(n => n.curso.idCurso === curso.idCurso), n => n.alumno.idAlumno);
  const promedios = alumnos
    .map(id => promedioPonderado(notasPorAlumno.get(id) ?? []))
    .filter((p): p is number => p !== null);
  const aprobados = promedios.filter(p => p >= NOTA_APROBATORIA).length;
  const asignacion = datos.asignaciones.find(a => a.estado && a.curso.idCurso === curso.idCurso);

  return {
    curso,
    docente: asignacion ? `${asignacion.docente.usuario.nombre} ${asignacion.docente.usuario.apellido}` : null,
    matriculados: alumnos.length,
    evaluados: promedios.length,
    sinNotas: alumnos.length - promedios.length,
    aprobados,
    desaprobados: promedios.length - aprobados,
    promedio: promedioSimple(promedios),
    porcentajeAprobados: porcentaje(aprobados, promedios.length)
  };
}

/**
 * Agrupa los cursos activos por sección. Los totales de la sección suman cada par alumno-curso
 * (un alumno con 3 cursos cuenta 3 veces en evaluados), y el promedio pondera igual cada curso del alumno.
 */
export function reportarPorSeccion(datos: DatosReporte): ReporteSeccion[] {
  const cursosActivos = datos.cursos.filter(c => c.estado);
  const porSeccion = agruparPor(cursosActivos, c => c.seccion.idSeccion);

  return [...porSeccion.values()]
    .map(cursos => {
      const seccion = cursos[0].seccion;
      const reportes = cursos.map(c => reportarCurso(c, datos)).sort((a, b) => a.curso.nombre.localeCompare(b.curso.nombre));
      const evaluados = reportes.reduce((s, r) => s + r.evaluados, 0);
      const aprobados = reportes.reduce((s, r) => s + r.aprobados, 0);
      const sumaPromedios = reportes.reduce((s, r) => s + (r.promedio ?? 0) * r.evaluados, 0);
      return {
        idSeccion: seccion.idSeccion,
        nombre: seccion.nombreSeccion,
        periodo: seccion.periodoAcademico,
        cursos: reportes,
        matriculados: reportes[0].matriculados,
        evaluados,
        aprobados,
        desaprobados: evaluados - aprobados,
        promedio: evaluados === 0 ? null : Math.round((sumaPromedios / evaluados) * 100) / 100,
        porcentajeAprobados: porcentaje(aprobados, evaluados)
      };
    })
    .sort((a, b) => b.periodo.localeCompare(a.periodo) || a.nombre.localeCompare(b.nombre));
}
