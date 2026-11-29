import { Pipe, PipeTransform } from '@angular/core';

/** Convierte el estado (TINYINT 1/0) en texto. Uso: {{ usuario.estado | estadoTexto }} */
@Pipe({ name: 'estadoTexto' })
export class EstadoTextoPipe implements PipeTransform {
  transform(estado: boolean | null | undefined): string {
    return estado ? 'Activo' : 'Inactivo';
  }
}
