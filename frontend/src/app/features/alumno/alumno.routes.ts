import { Routes } from '@angular/router';

/** Rutas del alumno (se cargan solo si el usuario es ALUMNO). */
export const ALUMNO_ROUTES: Routes = [
  {
    path: '',
    title: 'Inicio - Alumno',
    loadComponent: () => import('./inicio/inicio-alumno').then(m => m.InicioAlumno)
  },
  {
    path: 'notas',
    title: 'Mis notas',
    loadComponent: () => import('./mis-notas/mis-notas').then(m => m.MisNotas)
  }
];
