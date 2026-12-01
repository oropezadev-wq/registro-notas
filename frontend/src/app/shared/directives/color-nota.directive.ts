import { Directive, computed, input } from '@angular/core';
import { NOTA_APROBATORIA } from '../../core/utils/promedio';

/**
 * Pinta una nota en azul si aprueba y en rojo si desaprueba, como en las libretas de notas.
 * Uso: <span [appColorNota]="promedio">{{ promedio }}</span>
 */
@Directive({
  selector: '[appColorNota]',
  host: {
    '[class.text-primary]': 'clase() === "aprobada"',
    '[class.text-danger]': 'clase() === "desaprobada"',
    '[class.fw-semibold]': 'clase() !== null'
  }
})
export class ColorNotaDirective {
  readonly appColorNota = input<number | null | undefined>(null);

  readonly clase = computed(() => {
    const nota = this.appColorNota();
    if (nota === null || nota === undefined) {
      return null;
    }
    return Number(nota) >= NOTA_APROBATORIA ? 'aprobada' : 'desaprobada';
  });
}
