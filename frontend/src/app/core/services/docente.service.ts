import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Docente } from '../models/academico.model';

/** Lista de docentes (solo ADMIN). Se crean y desactivan desde Usuarios. */
@Injectable({ providedIn: 'root' })
export class DocenteService {
  private http = inject(HttpClient);

  listar(): Observable<Docente[]> {
    return this.http.get<Docente[]>(`${environment.apiUrl}/docentes`);
  }
}
