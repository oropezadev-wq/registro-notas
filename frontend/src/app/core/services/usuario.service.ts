import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Usuario, UsuarioRequest } from '../models/usuario.model';

/** CRUD de usuarios contra /api/usuarios (solo ADMIN). */
@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/usuarios`;

  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.apiUrl);
  }

  buscar(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/${id}`);
  }

  crear(datos: UsuarioRequest): Observable<Usuario> {
    return this.http.post<Usuario>(this.apiUrl, datos);
  }

  actualizar(id: number, datos: UsuarioRequest): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.apiUrl}/${id}`, datos);
  }

  /** En la API "eliminar" desactiva al usuario (no borra su historial). */
  desactivar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  existeDni(dni: string): Observable<boolean> {
    return this.http.get<boolean>(`${this.apiUrl}/existe-dni/${dni}`);
  }

  existeEmail(email: string): Observable<boolean> {
    return this.http.get<boolean>(`${this.apiUrl}/existe-email/${encodeURIComponent(email)}`);
  }
}
