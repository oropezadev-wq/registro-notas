import { describe, expect, it } from 'vitest';
import { coincidePersona } from './busqueda';

describe('Búsqueda de personas', () => {
  const persona = { dni: '30000001', nombre: 'Diego', apellido: 'Mendoza Flores' };

  it('encuentra por DNI completo o parcial', () => {
    expect(coincidePersona(persona, '30000001')).toBe(true);
    expect(coincidePersona(persona, '3000')).toBe(true);
    expect(coincidePersona(persona, '20000001')).toBe(false);
  });

  it('encuentra por nombre o apellido sin distinguir mayúsculas, y el texto vacío muestra a todos', () => {
    expect(coincidePersona(persona, 'mendoza')).toBe(true);
    expect(coincidePersona(persona, ' DIEGO ')).toBe(true);
    expect(coincidePersona(persona, '')).toBe(true);
  });
});
