import { Pipe, PipeTransform } from '@angular/core';
import { condicion } from '../../core/utils/promedio';

const TEXTO = { APROBADO: 'Aprobado', DESAPROBADO: 'Desaprobado', SIN_NOTAS: 'Sin notas' } as const;

/** Convierte un promedio en su condición. Uso: {{ promedio | condicionNota }} */
@Pipe({ name: 'condicionNota' })
export class CondicionNotaPipe implements PipeTransform {
  transform(promedio: number | null | undefined): string {
    return TEXTO[condicion(promedio ?? null)];
  }
}
