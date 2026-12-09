import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { SeccionService } from './seccion.service';
import { CursoService } from './curso.service';
import { MatriculaService } from './matricula.service';
import { AsignacionService } from './asignacion.service';
import { NotaService } from './nota.service';
import { PortalService } from './portal.service';

/** Comprueba que cada servicio llama al endpoint y método HTTP correctos. */
describe('Servicios REST', () => {
  let http: HttpTestingController;
  const api = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('SeccionService hace el CRUD sobre /secciones', () => {
    const servicio = TestBed.inject(SeccionService);
    servicio.listar().subscribe();
    servicio.crear({ nombreSeccion: '5to A', periodoAcademico: '2026-II', capacidadMaxima: 30, estado: true }).subscribe();
    servicio.actualizar(3, { nombreSeccion: '5to B', periodoAcademico: '2026-II', capacidadMaxima: 25, estado: true }).subscribe();
    servicio.eliminar(3).subscribe();

    expect(http.expectOne({ method: 'GET', url: `${api}/secciones` })).toBeTruthy();
    expect(http.expectOne({ method: 'POST', url: `${api}/secciones` }).request.body.nombreSeccion).toBe('5to A');
    expect(http.expectOne({ method: 'PUT', url: `${api}/secciones/3` }).request.body.capacidadMaxima).toBe(25);
    expect(http.expectOne({ method: 'DELETE', url: `${api}/secciones/3` })).toBeTruthy();
  });

  it('CursoService envía la sección como objeto con su id', () => {
    TestBed.inject(CursoService).crear({ nombre: 'Arte', descripcion: null, seccion: { idSeccion: 2 }, estado: true }).subscribe();
    const req = http.expectOne({ method: 'POST', url: `${api}/cursos` });
    expect(req.request.body.seccion).toEqual({ idSeccion: 2 });
  });

  it('MatriculaService.cambiarEstado solo envía el estado', () => {
    TestBed.inject(MatriculaService).cambiarEstado(7, false).subscribe();
    const req = http.expectOne({ method: 'PUT', url: `${api}/matriculas/7` });
    expect(req.request.body).toEqual({ estado: false });
  });

  it('AsignacionService lista /asignaciones', () => {
    TestBed.inject(AsignacionService).listar().subscribe();
    expect(http.expectOne({ method: 'GET', url: `${api}/asignaciones` })).toBeTruthy();
  });

  it('NotaService filtra por curso y hace el CRUD', () => {
    const servicio = TestBed.inject(NotaService);
    const nota = { idCurso: 1, idAlumno: 2, nombreEvaluacion: 'Práctica 1', calificacion: 15, ponderacion: 30, numeroEvaluacion: 1 };
    servicio.listarPorCurso(1).subscribe();
    servicio.registrar(nota).subscribe();
    servicio.actualizar(9, nota).subscribe();
    servicio.eliminar(9).subscribe();

    expect(http.expectOne({ method: 'GET', url: `${api}/notas?idCurso=1` })).toBeTruthy();
    expect(http.expectOne({ method: 'POST', url: `${api}/notas` }).request.body).toEqual(nota);
    expect(http.expectOne({ method: 'PUT', url: `${api}/notas/9` })).toBeTruthy();
    expect(http.expectOne({ method: 'DELETE', url: `${api}/notas/9` })).toBeTruthy();
  });

  it('PortalService consulta lo del docente y lo del alumno', () => {
    const servicio = TestBed.inject(PortalService);
    servicio.alumnosDelCurso(4).subscribe();
    servicio.notasDelAlumno().subscribe();
    expect(http.expectOne({ method: 'GET', url: `${api}/docente/cursos/4/alumnos` })).toBeTruthy();
    expect(http.expectOne({ method: 'GET', url: `${api}/alumno/notas` })).toBeTruthy();
  });
});
