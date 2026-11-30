import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NombreRol } from '../models/sesion.model';

/**
 * RoleGuard: revisa que el rol del usuario esté en data.roles de la ruta.
 * Ejemplo: { path: 'admin', canActivate: [roleGuard], data: { roles: ['ADMIN'] } }
 */
export const roleGuard: CanActivateFn = route => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const rolesPermitidos = (route.data['roles'] ?? []) as NombreRol[];

  if (authService.tieneRol(rolesPermitidos)) {
    return true;
  }
  return router.createUrlTree(['/acceso-denegado']);
};
