import { describe, expect, it } from 'vitest';
import { agruparPor, condicion, notaEnEvaluacion, ponderacionDisponible, ponderacionUsada, promedioPonderado } from './promedio';

describe('promedioPonderado', () => {
  it('sin notas devuelve null', () => {
    expect(promedioPonderado([])).toBeNull();
  });

  it('la evaluación pendiente cuenta 0: divide entre el 100 %', () => {
    // (15 x 30 + 17 x 30) / 100 = 9.6
    expect(promedioPonderado([{ calificacion: 15, ponderacion: 30 }, { calificacion: 17, ponderacion: 30 }])).toBe(9.6);
  });

  it('pondera cada nota según su peso', () => {
    // (12 x 20 + 14 x 30 + 18 x 50) / 100 = 15.6
    const notas = [
      { calificacion: 12, ponderacion: 20 },
      { calificacion: 14, ponderacion: 30 },
      { calificacion: 18, ponderacion: 50 }
    ];
    expect(promedioPonderado(notas)).toBe(15.6);
  });

  it('redondea a 2 decimales', () => {
    // 11.11 x 30 / 100 = 3.333
    expect(promedioPonderado([{ calificacion: 11.11, ponderacion: 30 }])).toBe(3.33);
  });

  it('acepta números que llegan como texto desde la API', () => {
    const notas = [{ calificacion: '14.5', ponderacion: '50' }] as unknown as { calificacion: number; ponderacion: number }[];
    expect(promedioPonderado(notas)).toBe(7.25);
  });
});

describe('ponderación', () => {
  const notas = [{ calificacion: 15, ponderacion: 30 }, { calificacion: 17, ponderacion: 30 }];

  it('suma el peso usado', () => {
    expect(ponderacionUsada(notas)).toBe(60);
  });

  it('calcula el peso disponible y nunca baja de 0', () => {
    expect(ponderacionDisponible(notas)).toBe(40);
    expect(ponderacionDisponible([{ calificacion: 10, ponderacion: 120 }])).toBe(0);
  });
});

describe('condicion', () => {
  it('aprueba desde 10.5 (11 redondeado)', () => {
    expect(condicion(10.5)).toBe('APROBADO');
    expect(condicion(20)).toBe('APROBADO');
  });

  it('desaprueba por debajo de 10.5', () => {
    expect(condicion(10.49)).toBe('DESAPROBADO');
    expect(condicion(0)).toBe('DESAPROBADO');
  });

  it('sin promedio no hay condición', () => {
    expect(condicion(null)).toBe('SIN_NOTAS');
  });
});

describe('agruparPor', () => {
  it('agrupa conservando el orden', () => {
    const grupos = agruparPor([{ id: 1, v: 'a' }, { id: 2, v: 'b' }, { id: 1, v: 'c' }], x => x.id);
    expect(grupos.get(1)?.map(x => x.v)).toEqual(['a', 'c']);
    expect(grupos.get(2)?.length).toBe(1);
    expect(grupos.has(3)).toBe(false);
  });
});

describe('notaEnEvaluacion', () => {
  it('cada nota se queda en su columna aunque se borre la evaluación 1', () => {
    const notas = [{ numeroEvaluacion: 2, calificacion: 14 }, { numeroEvaluacion: 3, calificacion: 16 }];
    expect(notaEnEvaluacion(notas, 1)).toBeUndefined();
    expect(notaEnEvaluacion(notas, 2)?.calificacion).toBe(14);
    expect(notaEnEvaluacion(notas, 3)?.calificacion).toBe(16);
  });
});
