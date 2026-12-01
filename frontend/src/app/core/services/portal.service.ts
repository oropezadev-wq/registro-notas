import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Curso } from '../models/curso.model';
import { Alumno, NotaCurso } from '../models/academico.model';

/** Consultas propias del docente y del alumno que iniciaron sesión. */
@Injectable({ providedIn: 'root' })
export class PortalService {
  private http = inject(HttpClient);

  cursosDelDocente(): Observable<Curso[]> {
    return this.http.get<Curso[]>(`${environment.apiUrl}/docente/cursos`);
  }

  /** Alumnos con matrícula activa en la sección de un curso del docente. */
  alumnosDelCurso(idCurso: number): Observable<Alumno[]> {
    return this.http.get<Alumno[]>(`${environment.apiUrl}/docente/cursos/${idCurso}/alumnos`);
  }

  cursosDelAlumno(): Observable<Curso[]> {
    return this.http.get<Curso[]>(`${environment.apiUrl}/alumno/cursos`);
  }

  notasDelAlumno(): Observable<NotaCurso[]> {
    return this.http.get<NotaCurso[]>(`${environment.apiUrl}/alumno/notas`);
  }
}
