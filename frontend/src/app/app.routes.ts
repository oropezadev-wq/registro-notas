import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { loginGuard } from './core/guards/login.guard';
import { Panel } from './layout/panel/panel';

/**
 * Rutas de la aplicación.
 * - Pública: /login (si ya hay sesión, el loginGuard lleva al inicio del rol).
 * - Protegidas: todo lo que está dentro del Panel pide sesión (authGuard) y cada
 *   módulo pide su rol (roleGuard). Los módulos se cargan con lazy loading.
 * - Cualquier otra dirección muestra la página 404.
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    title: 'Iniciar sesión',
    canActivate: [loginGuard],
    loadComponent: () => import('./features/auth/login/login').then(m => m.Login)
  },
  {
    path: '',
    component: Panel,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: 'admin',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] },
        loadChildren: () => import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES)
      },
      {
        path: 'docente',
        canActivate: [roleGuard],
        data: { roles: ['DOCENTE'] },
        loadChildren: () => import('./features/docente/docente.routes').then(m => m.DOCENTE_ROUTES)
      },
      {
        path: 'alumno',
        canActivate: [roleGuard],
        data: { roles: ['ALUMNO'] },
        loadChildren: () => import('./features/alumno/alumno.routes').then(m => m.ALUMNO_ROUTES)
      },
      {
        path: 'acceso-denegado',
        title: 'Acceso denegado',
        loadComponent: () => import('./pages/acceso-denegado/acceso-denegado').then(m => m.AccesoDenegado)
      }
    ]
  },
  {
    path: '**',
    title: 'Página no encontrada',
    loadComponent: () => import('./pages/no-encontrado/no-encontrado').then(m => m.NoEncontrado)
  }
];
