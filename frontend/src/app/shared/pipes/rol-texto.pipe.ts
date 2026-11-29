import { Pipe, PipeTransform } from '@angular/core';

/** Muestra el rol con un nombre legible: ADMIN -> Administrador. Uso: {{ usuario.nombreRol | rolTexto }} */
@Pipe({ name: 'rolTexto' })
export class RolTextoPipe implements PipeTransform {
  private nombres: Record<string, string> = {
    ADMIN: 'Administrador',
    DOCENTE: 'Docente',
    ALUMNO: 'Alumno'
  };

  transform(rol: string | null | undefined): string {
    if (!rol) {
      return '';
    }
    return this.nombres[rol] ?? rol;
  }
}
