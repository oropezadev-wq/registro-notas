import { Routes } from '@angular/router';

/** Rutas del administrador (se cargan solo si el usuario es ADMIN). */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    title: 'Inicio - Administrador',
    loadComponent: () => import('./inicio/inicio-admin').then(m => m.InicioAdmin)
  },
  {
    path: 'usuarios',
    title: 'Usuarios',
    loadComponent: () => import('./usuarios/usuarios').then(m => m.Usuarios)
  },
  {
    path: 'secciones',
    title: 'Secciones',
    loadComponent: () => import('./secciones/secciones').then(m => m.Secciones)
  },
  {
    path: 'cursos',
    title: 'Cursos',
    loadComponent: () => import('./cursos/cursos').then(m => m.Cursos)
  },
  {
    path: 'matriculas',
    title: 'Matrículas',
    loadComponent: () => import('./matriculas/matriculas').then(m => m.Matriculas)
  },
  {
    path: 'asignaciones',
    title: 'Asignaciones',
    loadComponent: () => import('./asignaciones/asignaciones').then(m => m.Asignaciones)
  },
  {
    path: 'notas',
    title: 'Notas',
    loadComponent: () => import('./notas/notas-admin').then(m => m.NotasAdmin)
  },
  {
    // Misma pantalla de notas que usa el docente; el administrador puede abrir cualquier curso.
    path: 'notas/:idCurso',
    title: 'Notas del curso',
    loadComponent: () => import('../docente/notas-curso/notas-curso').then(m => m.NotasCurso)
  },
  {
    path: 'roles',
    title: 'Roles',
    loadComponent: () => import('./roles/roles').then(m => m.Roles)
  },
  {
    path: 'reportes',
    title: 'Reportes',
    loadComponent: () => import('./reportes/reportes').then(m => m.Reportes)
  }
];
