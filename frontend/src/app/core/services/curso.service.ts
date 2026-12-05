import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService } from './crud.service';
import { Curso } from '../models/curso.model';
import { Alumno, CursoRequest } from '../models/academico.model';

/** CRUD de cursos contra /api/cursos (solo ADMIN). */
@Injectable({ providedIn: 'root' })
export class CursoService extends CrudService<Curso, CursoRequest> {
  constructor() {
    super('cursos');
  }

  /** Alumnos matriculados en la sección del curso (para que el administrador registre notas). */
  alumnosDelCurso(idCurso: number): Observable<Alumno[]> {
    return this.http.get<Alumno[]>(`${this.apiUrl}/${idCurso}/alumnos`);
  }
}
