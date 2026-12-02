import { Pipe, PipeTransform } from '@angular/core';
import { NotaPonderada, promedioPonderado } from '../../core/utils/promedio';

/** Promedio ponderado de una lista de notas. Uso: {{ notas | promedio | number: '1.2-2' }} */
@Pipe({ name: 'promedio' })
export class PromedioPipe implements PipeTransform {
  transform(notas: readonly NotaPonderada[] | null | undefined): number | null {
    return promedioPonderado(notas ?? []);
  }
}
