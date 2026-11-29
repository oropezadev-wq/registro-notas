import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { INICIO_POR_ROL, LoginRequest, LoginResponse, NombreRol, Sesion } from '../models/sesion.model';

const CLAVE_SESION = 'sesion_notas';

/**
 * Maneja el login y la sesión.
 * El token se guarda en sessionStorage (se borra al cerrar la pestaña) y
 * la sesión se cierra sola cuando vence el token.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/auth`;
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  /** Sesión actual; null si no hay nadie conectado. */
  readonly sesion = signal<Sesion | null>(this.leerSesionGuardada());
  readonly rol = computed(() => this.sesion()?.rol ?? null);

  constructor() {
    const sesion = this.sesion();
    if (sesion) {
      this.programarCierre(sesion.expiraEn);
    }
  }

  login(datos: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, datos).pipe(
      tap(respuesta => {
        const sesion: Sesion = {
          token: respuesta.token,
          dni: respuesta.dni,
          nombre: respuesta.nombre,
          rol: respuesta.rol,
          expiraEn: this.leerVencimiento(respuesta.token) ?? respuesta.expiraEn
        };
        sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
        this.sesion.set(sesion);
        this.programarCierre(sesion.expiraEn);
      })
    );
  }

  /** Cierra la sesión. Si vence el token se avisa en el login con ?motivo=expirada. */
  logout(motivo?: 'expirada'): void {
    sessionStorage.removeItem(CLAVE_SESION);
    this.sesion.set(null);
    if (this.temporizador) {
      clearTimeout(this.temporizador);
      this.temporizador = null;
    }
    this.router.navigate(['/login'], motivo ? { queryParams: { motivo } } : {});
  }

  getToken(): string | null {
    return this.sesion()?.token ?? null;
  }

  tokenVencido(): boolean {
    const sesion = this.sesion();
    return !sesion || Date.now() >= sesion.expiraEn;
  }

  estaAutenticado(): boolean {
    return !this.tokenVencido();
  }

  tieneRol(roles: NombreRol[]): boolean {
    const rol = this.rol();
    return rol !== null && roles.includes(rol);
  }

  /** Ruta de inicio según el rol del usuario conectado. */
  rutaInicio(): string {
    const rol = this.rol();
    return rol ? INICIO_POR_ROL[rol] : '/login';
  }

  /** Lee la fecha de vencimiento (exp) que viene dentro del JWT. */
  leerVencimiento(token: string): number | null {
    try {
      const parteDatos = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const datos = JSON.parse(atob(parteDatos));
      return typeof datos.exp === 'number' ? datos.exp * 1000 : null;
    } catch {
      return null;
    }
  }

  private leerSesionGuardada(): Sesion | null {
    const texto = sessionStorage.getItem(CLAVE_SESION);
    if (!texto) {
      return null;
    }
    try {
      const sesion = JSON.parse(texto) as Sesion;
      return Date.now() < sesion.expiraEn ? sesion : null;
    } catch {
      return null;
    }
  }

  private programarCierre(expiraEn: number): void {
    if (this.temporizador) {
      clearTimeout(this.temporizador);
    }
    const restante = expiraEn - Date.now();
    // setTimeout no acepta esperas mayores a ~24 días; el token dura 2 horas.
    this.temporizador = setTimeout(() => this.logout('expirada'), Math.max(restante, 0));
  }
}
