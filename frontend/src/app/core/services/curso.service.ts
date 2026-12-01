import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { Curso } from '../models/curso.model';
import { CursoRequest } from '../models/academico.model';

/** CRUD de cursos contra /api/cursos (solo ADMIN). */
@Injectable({ providedIn: 'root' })
export class CursoService extends CrudService<Curso, CursoRequest> {
  constructor() {
    super('cursos');
  }
}
