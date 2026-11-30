import { Directive, HostListener, inject } from '@angular/core';
import { NgControl } from '@angular/forms';

/**
 * Deja escribir solo dígitos en un campo (DNI, teléfono).
 * Uso: <input appSoloNumeros formControlName="dni" maxlength="8">
 */
@Directive({ selector: '[appSoloNumeros]' })
export class SoloNumerosDirective {
  private control = inject(NgControl, { optional: true });

  @HostListener('input', ['$event'])
  alEscribir(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const soloDigitos = campo.value.replace(/\D/g, '');
    if (soloDigitos !== campo.value) {
      campo.value = soloDigitos;
      this.control?.control?.setValue(soloDigitos);
    }
  }
}
