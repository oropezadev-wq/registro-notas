import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NombreRol } from '../../core/models/sesion.model';
import { RolTextoPipe } from '../../shared/pipes/rol-texto.pipe';

interface OpcionMenu {
  texto: string;
  ruta: string;
  icono: string;
}

/** Opciones del menú según el rol: cada usuario ve solo lo que puede usar. */
const MENU_POR_ROL: Record<NombreRol, OpcionMenu[]> = {
  ADMIN: [
    { texto: 'Inicio', ruta: '/admin', icono: 'bi-house' },
    { texto: 'Usuarios', ruta: '/admin/usuarios', icono: 'bi-people' },
    { texto: 'Secciones', ruta: '/admin/secciones', icono: 'bi-collection' },
    { texto: 'Cursos', ruta: '/admin/cursos', icono: 'bi-journal-bookmark' },
    { texto: 'Matrículas', ruta: '/admin/matriculas', icono: 'bi-person-check' },
    { texto: 'Asignaciones', ruta: '/admin/asignaciones', icono: 'bi-person-workspace' },
    { texto: 'Notas', ruta: '/admin/notas', icono: 'bi-pencil-square' },
    { texto: 'Roles', ruta: '/admin/roles', icono: 'bi-shield-lock' },
    { texto: 'Reportes', ruta: '/admin/reportes', icono: 'bi-bar-chart' }
  ],
  DOCENTE: [
    { texto: 'Mis cursos', ruta: '/docente', icono: 'bi-journal-text' }
  ],
  ALUMNO: [
    { texto: 'Mis cursos', ruta: '/alumno', icono: 'bi-journal-text' },
    { texto: 'Mis notas', ruta: '/alumno/notas', icono: 'bi-clipboard-data' }
  ]
};

/** Estructura de las páginas protegidas: barra de navegación + contenido de la ruta. */
@Component({
  selector: 'app-panel',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, RolTextoPipe],
  templateUrl: './panel.html'
})
export class Panel {
  private authService = inject(AuthService);

  readonly sesion = this.authService.sesion;
  readonly menu = computed(() => {
    const rol = this.authService.rol();
    return rol ? MENU_POR_ROL[rol] : [];
  });
  readonly menuAbierto = signal(false);

  cerrarSesion(): void {
    this.authService.logout();
  }
}
