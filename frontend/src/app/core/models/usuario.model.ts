import { NombreRol } from './sesion.model';

export interface Rol {
  idRol: number;
  nombreRol: NombreRol;
  descripcion: string | null;
}

/** Datos que se envían al editar un rol. */
export interface RolRequest {
  nombreRol: NombreRol;
  descripcion: string;
}

/** Usuario como lo devuelve GET /api/usuarios (sin contraseña). */
export interface Usuario {
  idUsuario: number;
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  estado: boolean;
  fechaCreacion: string;
  idRol: number;
  nombreRol: NombreRol;
  idDocente: number | null;
  especialidad: string | null;
  gradoAcademico: string | null;
  idAlumno: number | null;
  dniApoderado: string | null;
  fechaNacimiento: string | null;
  telefono: string | null;
}

/** Datos que se envían al crear o editar un usuario. */
export interface UsuarioRequest {
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  /** Obligatoria al crear; al editar, null mantiene la contraseña actual. */
  password: string | null;
  estado: boolean;
  idRol: number;
  especialidad: string | null;
  gradoAcademico: string | null;
  telefono: string | null;
  dniApoderado: string | null;
  fechaNacimiento: string | null;
}
