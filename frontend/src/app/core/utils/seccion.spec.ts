import { describe, expect, it } from 'vitest';
import { ordenarNombreSeccion, periodoActual, periodosDisponibles } from './seccion';

describe('Utilidades de sección', () => {
  it('ordena el nombre: quita espacios de más y pone la letra en mayúscula', () => {
    expect(ordenarNombreSeccion('  3ro   a ')).toBe('3ro A');
    expect(ordenarNombreSeccion('4to B')).toBe('4to B');
    expect(ordenarNombreSeccion('Ciclo I')).toBe('Ciclo I');
    expect(ordenarNombreSeccion('Quinto')).toBe('Quinto');
  });

  it('ofrece los periodos del año actual y del siguiente', () => {
    expect(periodosDisponibles(2026)).toEqual(['2026-I', '2026-II', '2027-I', '2027-II']);
  });

  it('calcula el periodo en curso por el mes', () => {
    expect(periodoActual(new Date(2026, 2, 10))).toBe('2026-I');
    expect(periodoActual(new Date(2026, 11, 4))).toBe('2026-II');
  });
});
