import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Operaciones CRUD comunes contra /api/{recurso}.
 * Cada entidad tiene su propio servicio que hereda de esta clase y agrega lo que necesite.
 * T = lo que devuelve la API; R = lo que se envía al crear o editar.
 */
export abstract class CrudService<T, R> {
  protected http = inject(HttpClient);
  protected readonly apiUrl: string;

  protected constructor(recurso: string) {
    this.apiUrl = `${environment.apiUrl}/${recurso}`;
  }

  listar(): Observable<T[]> {
    return this.http.get<T[]>(this.apiUrl);
  }

  buscar(id: number): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}/${id}`);
  }

  crear(datos: R): Observable<T> {
    return this.http.post<T>(this.apiUrl, datos);
  }

  actualizar(id: number, datos: R): Observable<T> {
    return this.http.put<T>(`${this.apiUrl}/${id}`, datos);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
