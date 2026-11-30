import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

/** Se muestra cuando el roleGuard bloquea una ruta que no corresponde al rol del usuario. */
@Component({
  selector: 'app-acceso-denegado',
  imports: [RouterLink],
  template: `
    <div class="text-center py-5">
      <i class="bi bi-shield-lock fs-1 text-danger"></i>
      <h1 class="h3 mt-2">Acceso denegado</h1>
      <p class="text-muted">Su rol no tiene permiso para ver esta página.</p>
      <a class="btn btn-primary" [routerLink]="rutaInicio">Ir a mi inicio</a>
    </div>
  `
})
export class AccesoDenegado {
  readonly rutaInicio = inject(AuthService).rutaInicio();
}
