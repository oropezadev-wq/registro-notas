import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Alumno } from '../models/academico.model';

/** Lista de alumnos (solo ADMIN). Se crean y desactivan desde Usuarios. */
@Injectable({ providedIn: 'root' })
export class AlumnoService {
  private http = inject(HttpClient);

  listar(): Observable<Alumno[]> {
    return this.http.get<Alumno[]>(`${environment.apiUrl}/alumnos`);
  }
}
