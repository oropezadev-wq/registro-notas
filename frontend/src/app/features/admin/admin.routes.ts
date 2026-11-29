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
  }
];
