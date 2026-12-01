import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Validadores de los formularios de secciones, matrículas y notas. */
export class AcademicoValidators {
  /** La ponderación no puede pasar de lo que queda disponible para el alumno en el curso. */
  static ponderacionDisponible(disponible: () => number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const valor = control.value;
      if (valor === null || valor === '' || valor === undefined) {
        return null;
      }
      const maximo = disponible();
      return Number(valor) > maximo ? { ponderacionExcedida: { disponible: maximo } } : null;
    };
  }

  /** Como máximo 2 decimales (la base guarda DECIMAL(5,2)). */
  static maximoDosDecimales(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const valor = control.value;
      if (valor === null || valor === '' || valor === undefined) {
        return null;
      }
      return /^\d+(\.\d{1,2})?$/.test(String(valor)) ? null : { decimales: true };
    };
  }

  /** Periodo académico con el formato 2026-I o 2026-II. */
  static periodoAcademico(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const valor = String(control.value ?? '').trim();
      if (!valor) {
        return null;
      }
      return /^\d{4}-(I|II|III)$/.test(valor) ? null : { periodo: true };
    };
  }
}
