import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

/** Página 404: la dirección no existe. */
@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink],
  template: `
    <main class="container py-5 text-center">
      <i class="bi bi-signpost-split fs-1 text-secondary"></i>
      <h1 class="display-5 mt-2">404</h1>
      <p class="lead">La página que busca no existe.</p>
      <a class="btn btn-primary" [routerLink]="rutaInicio">Volver al inicio</a>
    </main>
  `
})
export class NoEncontrado {
  readonly rutaInicio = inject(AuthService).rutaInicio();
}
