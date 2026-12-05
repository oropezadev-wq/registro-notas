/** Datos mínimos de una persona para buscarla. */
export interface PersonaBuscable {
  dni: string;
  nombre: string;
  apellido: string;
}

/** true si el texto aparece en el DNI, el nombre o el apellido (sin distinguir mayúsculas). Texto vacío: todos. */
export function coincidePersona(persona: PersonaBuscable, texto: string): boolean {
  const buscado = texto.trim().toLowerCase();
  return !buscado || `${persona.dni} ${persona.nombre} ${persona.apellido}`.toLowerCase().includes(buscado);
}
