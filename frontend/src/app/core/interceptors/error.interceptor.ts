import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Atrapa los errores HTTP (catchError) y los convierte en un mensaje claro para la pantalla.
 * - 0: la API no responde.
 * - 401: token inválido o vencido -> se cierra la sesión.
 * - 403: el rol no tiene permiso.
 * - Otros: se usa el "message" que envía la API.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let mensaje: string = error.error?.message ?? 'Ocurrió un error. Intente nuevamente.';

      if (error.status === 0) {
        mensaje = 'No se pudo conectar con la API. Verifique que esté encendida.';
      } else if (error.status === 401 && !req.url.includes('/auth/login')) {
        mensaje = 'La sesión expiró. Inicie sesión nuevamente.';
        authService.logout('expirada');
      } else if (error.status === 403) {
        mensaje = error.error?.message ?? 'No tiene permiso para realizar esta acción.';
      }
      return throwError(() => new Error(mensaje));
    })
  );
};
