import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** AuthGuard: deja pasar solo si hay sesión con un token que no ha vencido. */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.estaAutenticado()) {
    return true;
  }
  // Si había sesión pero el token venció, se avisa en el login.
  if (authService.sesion()) {
    authService.logout('expirada');
    return false;
  }
  return router.createUrlTree(['/login']);
};
