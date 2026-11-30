/** Roles que existen en la tabla rol. */
export type NombreRol = 'ADMIN' | 'DOCENTE' | 'ALUMNO';

export interface LoginRequest {
  dni: string;
  contrasena: string;
}

/** Respuesta de POST /api/auth/login. */
export interface LoginResponse {
  token: string;
  dni: string;
  nombre: string;
  rol: NombreRol;
  expiraEn: number;
}

/** Datos de la sesión que se guardan en sessionStorage. */
export interface Sesion {
  token: string;
  dni: string;
  nombre: string;
  rol: NombreRol;
  /** Momento en que vence el token, en milisegundos (se lee del propio JWT). */
  expiraEn: number;
}

/** Página de inicio de cada rol después del login. */
export const INICIO_POR_ROL: Record<NombreRol, string> = {
  ADMIN: '/admin',
  DOCENTE: '/docente',
  ALUMNO: '/alumno'
};
