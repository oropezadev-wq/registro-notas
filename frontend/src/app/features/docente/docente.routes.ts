import { Routes } from '@angular/router';

/** Rutas del docente (se cargan solo si el usuario es DOCENTE). */
export const DOCENTE_ROUTES: Routes = [
  {
    path: '',
    title: 'Inicio - Docente',
    loadComponent: () => import('./inicio/inicio-docente').then(m => m.InicioDocente)
  }
];
