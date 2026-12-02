import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { AsignacionCurso, AsignacionRequest } from '../models/academico.model';

/** CRUD de asignaciones docente-curso contra /api/asignaciones (solo ADMIN). */
@Injectable({ providedIn: 'root' })
export class AsignacionService extends CrudService<AsignacionCurso, AsignacionRequest> {
  constructor() {
    super('asignaciones');
  }
}
