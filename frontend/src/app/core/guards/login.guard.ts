import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** LoginGuard: si ya hay sesión, no muestra el login y lleva al inicio de su rol. */
export const loginGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.estaAutenticado()) {
    return router.createUrlTree([authService.rutaInicio()]);
  }
  return true;
};
