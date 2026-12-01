import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { Matricula, MatriculaRequest } from '../models/academico.model';

/** CRUD de matrículas contra /api/matriculas (solo ADMIN). */
@Injectable({ providedIn: 'root' })
export class MatriculaService extends CrudService<Matricula, MatriculaRequest> {
  constructor() {
    super('matriculas');
  }

  /** Retira (false) o reactiva (true) la matrícula sin borrarla. */
  cambiarEstado(id: number, estado: boolean) {
    return this.actualizar(id, { estado });
  }
}
