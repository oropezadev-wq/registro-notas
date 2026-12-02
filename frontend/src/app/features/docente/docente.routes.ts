import { Routes } from '@angular/router';

/** Rutas del docente (se cargan solo si el usuario es DOCENTE). */
export const DOCENTE_ROUTES: Routes = [
  {
    path: '',
    title: 'Inicio - Docente',
    loadComponent: () => import('./inicio/inicio-docente').then(m => m.InicioDocente)
  },
  {
    // El idCurso se valida en la API: si el curso no está asignado al docente responde 403.
    path: 'curso/:idCurso',
    title: 'Notas del curso',
    loadComponent: () => import('./notas-curso/notas-curso').then(m => m.NotasCurso)
  }
];
