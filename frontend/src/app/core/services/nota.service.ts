import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotaCurso, NotaRequest } from '../models/academico.model';

/** CRUD de notas contra /api/notas (ADMIN o el DOCENTE del curso). */
@Injectable({ providedIn: 'root' })
export class NotaService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/notas`;

  listarPorCurso(idCurso: number): Observable<NotaCurso[]> {
    return this.http.get<NotaCurso[]>(this.apiUrl, { params: { idCurso } });
  }

  registrar(datos: NotaRequest): Observable<NotaCurso> {
    return this.http.post<NotaCurso>(this.apiUrl, datos);
  }

  actualizar(id: number, datos: NotaRequest): Observable<NotaCurso> {
    return this.http.put<NotaCurso>(`${this.apiUrl}/${id}`, datos);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
