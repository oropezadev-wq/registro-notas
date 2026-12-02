import { describe, expect, it } from 'vitest';
import { FormControl } from '@angular/forms';
import { AcademicoValidators } from './academico.validators';

describe('AcademicoValidators', () => {
  it('ponderacionDisponible rechaza un peso mayor al que queda', () => {
    let disponible = 40;
    const validador = AcademicoValidators.ponderacionDisponible(() => disponible);
    expect(validador(new FormControl(40))).toBeNull();
    expect(validador(new FormControl(50))).toEqual({ ponderacionExcedida: { disponible: 40 } });
    // Lee el disponible en cada validación (cambia al elegir otro alumno).
    disponible = 100;
    expect(validador(new FormControl(50))).toBeNull();
    expect(validador(new FormControl(null))).toBeNull();
  });

  it('maximoDosDecimales', () => {
    const validador = AcademicoValidators.maximoDosDecimales();
    expect(validador(new FormControl(15))).toBeNull();
    expect(validador(new FormControl(17.25))).toBeNull();
    expect(validador(new FormControl(17.255))).toEqual({ decimales: true });
    expect(validador(new FormControl(''))).toBeNull();
  });

  it('periodoAcademico acepta 2026-I y 2026-II', () => {
    const validador = AcademicoValidators.periodoAcademico();
    expect(validador(new FormControl('2026-I'))).toBeNull();
    expect(validador(new FormControl('2026-II'))).toBeNull();
    expect(validador(new FormControl('2026'))).toEqual({ periodo: true });
    expect(validador(new FormControl('II-2026'))).toEqual({ periodo: true });
  });
});
