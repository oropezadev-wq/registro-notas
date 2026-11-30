import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Agrega "Authorization: Bearer <token>" a cada petición a la API.
 * Si el token ya venció, no envía la petición y cierra la sesión.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  if (!token || req.url.includes('/auth/login')) {
    return next(req);
  }
  if (authService.tokenVencido()) {
    authService.logout('expirada');
    return throwError(() => new Error('La sesión expiró. Inicie sesión nuevamente.'));
  }

  const conToken = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  return next(conToken);
};
