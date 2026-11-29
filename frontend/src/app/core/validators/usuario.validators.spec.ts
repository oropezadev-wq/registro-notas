import { describe, expect, it } from 'vitest';
import { FormControl } from '@angular/forms';
import { UsuarioValidators } from './usuario.validators';

describe('UsuarioValidators', () => {
  it('sinSoloEspacios rechaza un texto con solo espacios', () => {
    const validar = UsuarioValidators.sinSoloEspacios();
    expect(validar(new FormControl('   '))).toEqual({ soloEspacios: true });
    expect(validar(new FormControl('Ana'))).toBeNull();
    expect(validar(new FormControl(''))).toBeNull();
  });

  it('fechaPasada acepta fechas anteriores y rechaza hoy o futuras', () => {
    const validar = UsuarioValidators.fechaPasada();
    const manana = new Date();
    manana.setDate(manana.getDate() + 1);
    const mananaTexto = `${manana.getFullYear()}-${String(manana.getMonth() + 1).padStart(2, '0')}-${String(manana.getDate()).padStart(2, '0')}`;

    expect(validar(new FormControl('2010-05-20'))).toBeNull();
    expect(validar(new FormControl(mananaTexto))).toEqual({ fechaFutura: true });
    expect(validar(new FormControl(''))).toBeNull();
  });
});
