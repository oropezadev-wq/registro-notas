import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { Seccion } from '../models/curso.model';
import { SeccionRequest } from '../models/academico.model';

/** CRUD de secciones contra /api/secciones (solo ADMIN). */
@Injectable({ providedIn: 'root' })
export class SeccionService extends CrudService<Seccion, SeccionRequest> {
  constructor() {
    super('secciones');
  }
}
