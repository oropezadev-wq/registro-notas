import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { Usuario } from '../../../core/models/usuario.model';

/** Inicio del administrador: resumen de usuarios y accesos a los mantenimientos. */
@Component({
  selector: 'app-inicio-admin',
  imports: [RouterLink],
  templateUrl: './inicio-admin.html'
})
export class InicioAdmin implements OnInit {
  private usuarioService = inject(UsuarioService);

  readonly nombre = inject(AuthService).sesion()?.nombre ?? '';
  readonly usuarios = signal<Usuario[]>([]);
  readonly mensajeError = signal('');

  /** Accesos a los mantenimientos académicos. */
  readonly accesos = [
    { titulo: 'Secciones', ruta: '/admin/secciones', icono: 'bi-collection',
      descripcion: 'Grupos por periodo académico y su capacidad.' },
    { titulo: 'Cursos', ruta: '/admin/cursos', icono: 'bi-journal-bookmark',
      descripcion: 'Cursos que se dictan en cada sección.' },
    { titulo: 'Matrículas', ruta: '/admin/matriculas', icono: 'bi-person-check',
      descripcion: 'Matricular, retirar o reactivar alumnos en una sección.' },
    { titulo: 'Asignaciones', ruta: '/admin/asignaciones', icono: 'bi-person-workspace',
      descripcion: 'Qué docente dicta cada curso.' },
    { titulo: 'Notas', ruta: '/admin/notas', icono: 'bi-pencil-square',
      descripcion: 'Registrar, editar o eliminar notas de cualquier curso.' },
    { titulo: 'Roles', ruta: '/admin/roles', icono: 'bi-shield-lock',
      descripcion: 'Roles del sistema y cuántos usuarios tiene cada uno.' },
    { titulo: 'Reportes', ruta: '/admin/reportes', icono: 'bi-bar-chart',
      descripcion: 'Promedio, aprobados y desaprobados por curso y sección.' }
  ];

  readonly totalActivos = computed(() => this.usuarios().filter(u => u.estado).length);
  readonly totalDocentes = computed(() => this.usuarios().filter(u => u.nombreRol === 'DOCENTE').length);
  readonly totalAlumnos = computed(() => this.usuarios().filter(u => u.nombreRol === 'ALUMNO').length);

  ngOnInit(): void {
    this.usuarioService.listar().subscribe({
      next: lista => this.usuarios.set(lista),
      error: (error: Error) => this.mensajeError.set(error.message)
    });
  }
}
