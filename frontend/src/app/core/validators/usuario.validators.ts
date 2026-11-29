import { AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';
import { UsuarioService } from '../services/usuario.service';

/** Validadores propios del formulario de usuarios. */
export class UsuarioValidators {

  /** Rechaza textos que solo tienen espacios. */
  static sinSoloEspacios(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const valor = control.value as string | null;
      return valor && valor.trim().length === 0 ? { soloEspacios: true } : null;
    };
  }

  /** La fecha (yyyy-MM-dd) debe ser anterior a hoy. */
  static fechaPasada(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const valor = control.value as string | null;
      if (!valor) {
        return null;
      }
      const hoy = new Date();
      const hoyTexto = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
      return valor < hoyTexto ? null : { fechaFutura: true };
    };
  }

  /**
   * Consulta a la API si el DNI ya está registrado. Espera 400 ms después de escribir
   * para no hacer una petición por cada tecla.
   */
  static dniDisponible(servicio: UsuarioService): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      if (!control.value || control.disabled) {
        return of(null);
      }
      return timer(400).pipe(
        switchMap(() => servicio.existeDni(control.value)),
        map(existe => (existe ? { dniRepetido: true } : null)),
        catchError(() => of(null))
      );
    };
  }

  /** Igual que el DNI, pero se omite si el correo es el que ya tenía el usuario que se edita. */
  static emailDisponible(servicio: UsuarioService, emailActual: () => string | null): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      const valor = (control.value as string | null)?.trim();
      if (!valor || valor.toLowerCase() === emailActual()?.toLowerCase()) {
        return of(null);
      }
      return timer(400).pipe(
        switchMap(() => servicio.existeEmail(valor)),
        map(existe => (existe ? { emailRepetido: true } : null)),
        catchError(() => of(null))
      );
    };
  }
}
