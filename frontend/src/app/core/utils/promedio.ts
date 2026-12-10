/**
 * Cálculo del promedio de notas (escala vigesimal de 0 a 20).
 * Cada nota tiene una ponderación en %; el promedio considera las 3 evaluaciones del curso:
 *   promedio = suma(calificación x ponderación) / 100
 * Una evaluación que aún no tiene nota cuenta como 0, así el promedio es siempre el final del curso.
 */

export const MAXIMO_NOTAS = 3;
export const PONDERACION_TOTAL = 100;
/** En la escala vigesimal 10.5 se redondea a 11, que es la nota mínima aprobatoria. */
export const NOTA_APROBATORIA = 10.5;

export interface NotaPonderada {
  calificacion: number;
  ponderacion: number;
}

export type Condicion = 'APROBADO' | 'DESAPROBADO' | 'SIN_NOTAS';

/** Promedio ponderado sobre el 100 % (lo pendiente cuenta 0), redondeado a 2 decimales, o null si no hay notas. */
export function promedioPonderado(notas: readonly NotaPonderada[]): number | null {
  if (notas.length === 0) {
    return null;
  }
  const suma = notas.reduce((total, n) => total + Number(n.calificacion) * Number(n.ponderacion), 0);
  return Math.round((suma / PONDERACION_TOTAL) * 100) / 100;
}

/** Suma de las ponderaciones registradas (en %). */
export function ponderacionUsada(notas: readonly NotaPonderada[]): number {
  return notas.reduce((total, n) => total + Number(n.ponderacion), 0);
}

/** Cuánto % queda para nuevas evaluaciones. */
export function ponderacionDisponible(notas: readonly NotaPonderada[]): number {
  return Math.max(0, PONDERACION_TOTAL - ponderacionUsada(notas));
}

/** Nota que ocupa la evaluación 1, 2 o 3, o undefined si está pendiente. */
export function notaEnEvaluacion<T extends { numeroEvaluacion: number }>(notas: readonly T[], numero: number): T | undefined {
  return notas.find(n => n.numeroEvaluacion === numero);
}

export function condicion(promedio: number | null): Condicion {
  if (promedio === null) {
    return 'SIN_NOTAS';
  }
  return promedio >= NOTA_APROBATORIA ? 'APROBADO' : 'DESAPROBADO';
}

/** Agrupa una lista por una clave (por ejemplo, las notas por alumno o por curso). */
export function agruparPor<T>(lista: readonly T[], clave: (item: T) => number): Map<number, T[]> {
  const grupos = new Map<number, T[]>();
  for (const item of lista) {
    const k = clave(item);
    grupos.set(k, [...(grupos.get(k) ?? []), item]);
  }
  return grupos;
}
