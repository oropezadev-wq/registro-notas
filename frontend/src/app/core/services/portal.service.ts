import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Curso } from '../models/curso.model';

/** Consultas propias del docente y del alumno que iniciaron sesión. */
@Injectable({ providedIn: 'root' })
export class PortalService {
  private http = inject(HttpClient);

  cursosDelDocente(): Observable<Curso[]> {
    return this.http.get<Curso[]>(`${environment.apiUrl}/docente/cursos`);
  }

  cursosDelAlumno(): Observable<Curso[]> {
    return this.http.get<Curso[]>(`${environment.apiUrl}/alumno/cursos`);
  }
}
