/**
 * Ordena el nombre de una sección para que todas se vean igual:
 * quita espacios de más y pone en mayúscula la letra final ("3ro  a" -> "3ro A").
 */
export function ordenarNombreSeccion(texto: string): string {
  const palabras = texto.trim().split(/\s+/).filter(p => p !== '');
  const ultima = palabras.length - 1;
  if (ultima >= 0 && /^[a-zñ]$/i.test(palabras[ultima])) {
    palabras[ultima] = palabras[ultima].toUpperCase();
  }
  return palabras.join(' ');
}

/** Periodos que se ofrecen al crear una sección: el año actual y el siguiente, semestres I y II. */
export function periodosDisponibles(anioActual: number): string[] {
  return [anioActual, anioActual + 1].flatMap(anio => [`${anio}-I`, `${anio}-II`]);
}

/** Periodo en curso: semestre I de enero a junio y II de julio a diciembre. */
export function periodoActual(fecha: Date): string {
  return `${fecha.getFullYear()}-${fecha.getMonth() < 6 ? 'I' : 'II'}`;
}
