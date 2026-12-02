import { Component, model } from '@angular/core';

/**
 * Alertas de éxito y error de una pantalla, que se pueden cerrar.
 * Uso: <app-mensajes [(exito)]="mensajeExito" [(error)]="mensajeError" />
 */
@Component({
  selector: 'app-mensajes',
  template: `
    @if (exito()) {
      <div class="alert alert-success alert-dismissible" role="alert">
        <i class="bi bi-check-circle me-1"></i>{{ exito() }}
        <button type="button" class="btn-close" aria-label="Cerrar" (click)="exito.set('')"></button>
      </div>
    }
    @if (error()) {
      <div class="alert alert-danger alert-dismissible" role="alert">
        <i class="bi bi-exclamation-triangle me-1"></i>{{ error() }}
        <button type="button" class="btn-close" aria-label="Cerrar" (click)="error.set('')"></button>
      </div>
    }
  `
})
export class Mensajes {
  readonly exito = model('');
  readonly error = model('');
}
