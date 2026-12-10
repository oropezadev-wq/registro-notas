import { describe, expect, it } from 'vitest';
import { Curso, Seccion } from '../models/curso.model';
import { Alumno, AsignacionCurso, Matricula, NotaCurso } from '../models/academico.model';
import { DatosReporte, porcentaje, promedioSimple, reportarCurso, reportarPorSeccion } from './reporte';

const seccion = (id: number, periodo = '2026-II'): Seccion =>
  ({ idSeccion: id, nombreSeccion: `Sección ${id}`, periodoAcademico: periodo, capacidadMaxima: 30, estado: true });

const curso = (id: number, s: Seccion, nombre = `Curso ${id}`, estado = true): Curso =>
  ({ idCurso: id, seccion: s, nombre, descripcion: null, estado, fechaCreacion: '2026-08-01' });

const alumno = (id: number): Alumno => ({
  idAlumno: id, dniApoderado: null, telefono: null, fechaNacimiento: null,
  usuario: { idUsuario: id, dni: `3000000${id}`, nombre: `Alumno${id}`, apellido: 'Prueba', email: `a${id}@correo.pe`, estado: true }
});

const matricula = (idAlumno: number, s: Seccion, estado = true): Matricula =>
  ({ idMatricula: idAlumno * 10 + s.idSeccion, alumno: alumno(idAlumno), seccion: s, fechaMatricula: '2026-08-01', estado });

let idNota = 1;
const nota = (c: Curso, idAlumno: number, calificacion: number, ponderacion: number): NotaCurso =>
  ({ idNota: idNota++, curso: c, alumno: alumno(idAlumno), nombreEvaluacion: 'Ev', calificacion, ponderacion, numeroEvaluacion: 1, fechaRegistro: '2026-09-01' });

const asignacion = (c: Curso, nombre: string, estado = true): AsignacionCurso => ({
  idAsignacion: c.idCurso, curso: c, estado, fechaAsignacion: '2026-08-01',
  docente: {
    idDocente: 1, especialidad: null, gradoAcademico: null, telefono: null,
    usuario: { idUsuario: 9, dni: '20000001', nombre, apellido: 'Docente', email: 'd@correo.pe', estado: true }
  }
});

describe('promedioSimple y porcentaje', () => {
  it('promedian y redondean a 2 decimales', () => {
    expect(promedioSimple([])).toBeNull();
    expect(promedioSimple([10, 11, 12.5])).toBe(11.17);
  });

  it('el porcentaje sobre 0 es null', () => {
    expect(porcentaje(1, 0)).toBeNull();
    expect(porcentaje(2, 3)).toBe(67);
  });
});

describe('reportarCurso', () => {
  const s1 = seccion(1);
  const mate = curso(1, s1, 'Matemática');

  it('cuenta matriculados activos, evaluados, aprobados y el promedio del curso', () => {
    const datos: DatosReporte = {
      cursos: [mate],
      matriculas: [matricula(1, s1), matricula(2, s1), matricula(3, s1), matricula(4, s1, false)],
      asignaciones: [asignacion(mate, 'Ana', false), asignacion(mate, 'Luis')],
      notas: [
        // Alumno 1: (16 x 50 + 18 x 50) / 100 = 17
        nota(mate, 1, 16, 50), nota(mate, 1, 18, 50),
        // Alumno 2: 8 x 30 / 100 = 2.4 (las evaluaciones pendientes cuentan 0)
        nota(mate, 2, 8, 30),
        // Alumno 4 está retirado: su nota no cuenta
        nota(mate, 4, 20, 100)
      ]
    };
    const r = reportarCurso(mate, datos);

    expect(r.matriculados).toBe(3);
    expect(r.evaluados).toBe(2);
    expect(r.sinNotas).toBe(1);
    expect(r.aprobados).toBe(1);
    expect(r.desaprobados).toBe(1);
    // (17 + 2.4) / 2 = 9.7
    expect(r.promedio).toBe(9.7);
    expect(r.porcentajeAprobados).toBe(50);
    expect(r.docente).toBe('Luis Docente');
  });

  it('sin notas el promedio y el porcentaje quedan en null', () => {
    const r = reportarCurso(mate, { cursos: [mate], matriculas: [matricula(1, s1)], asignaciones: [], notas: [] });
    expect(r.promedio).toBeNull();
    expect(r.porcentajeAprobados).toBeNull();
    expect(r.docente).toBeNull();
  });
});

describe('reportarPorSeccion', () => {
  it('agrupa los cursos activos por sección y suma los pares alumno-curso', () => {
    const s1 = seccion(1, '2026-II');
    const s2 = seccion(2, '2026-I');
    const mate = curso(1, s1, 'Matemática');
    const arte = curso(2, s1, 'Arte');
    const inactivo = curso(3, s1, 'Inactivo', false);
    const fisica = curso(4, s2, 'Física');
    const datos: DatosReporte = {
      cursos: [mate, arte, inactivo, fisica],
      matriculas: [matricula(1, s1), matricula(2, s1), matricula(3, s2)],
      asignaciones: [],
      notas: [nota(mate, 1, 14, 100), nota(mate, 2, 10, 100), nota(arte, 1, 18, 100), nota(fisica, 3, 11, 100)]
    };

    const [primera, segunda] = reportarPorSeccion(datos);

    // El periodo más reciente va primero y los cursos van en orden alfabético.
    expect(primera.periodo).toBe('2026-II');
    expect(primera.cursos.map(c => c.curso.nombre)).toEqual(['Arte', 'Matemática']);
    expect(primera.matriculados).toBe(2);
    expect(primera.evaluados).toBe(3);
    expect(primera.aprobados).toBe(2);
    expect(primera.desaprobados).toBe(1);
    // (14 + 10 + 18) / 3 = 14
    expect(primera.promedio).toBe(14);
    expect(primera.porcentajeAprobados).toBe(67);

    expect(segunda.nombre).toBe('Sección 2');
    expect(segunda.promedio).toBe(11);
  });
});
