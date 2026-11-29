import { describe, expect, it } from 'vitest';
import { RolTextoPipe } from './rol-texto.pipe';
import { EstadoTextoPipe } from './estado-texto.pipe';
import { FiltroUsuariosPipe } from './filtro-usuarios.pipe';
import { Usuario } from '../../core/models/usuario.model';

function usuario(dni: string, nombre: string, rol: Usuario['nombreRol']): Usuario {
  return {
    idUsuario: Number(dni), dni, nombre, apellido: 'Prueba', email: `${nombre.toLowerCase()}@correo.pe`,
    estado: true, fechaCreacion: '2026-01-01T00:00:00', idRol: 1, nombreRol: rol,
    idDocente: null, especialidad: null, gradoAcademico: null, idAlumno: null,
    dniApoderado: null, fechaNacimiento: null, telefono: null
  };
}

describe('RolTextoPipe', () => {
  const pipe = new RolTextoPipe();

  it('muestra el nombre legible del rol', () => {
    expect(pipe.transform('ADMIN')).toBe('Administrador');
    expect(pipe.transform('DOCENTE')).toBe('Docente');
    expect(pipe.transform('ALUMNO')).toBe('Alumno');
  });

  it('devuelve vacío si no hay rol', () => {
    expect(pipe.transform(null)).toBe('');
  });
});

describe('EstadoTextoPipe', () => {
  it('convierte el estado en Activo o Inactivo', () => {
    const pipe = new EstadoTextoPipe();
    expect(pipe.transform(true)).toBe('Activo');
    expect(pipe.transform(false)).toBe('Inactivo');
  });
});

describe('FiltroUsuariosPipe', () => {
  const pipe = new FiltroUsuariosPipe();
  const lista = [
    usuario('11111111', 'Ana', 'DOCENTE'),
    usuario('22222222', 'Luis', 'ALUMNO'),
    usuario('33333333', 'Rosa', 'ALUMNO')
  ];

  it('sin filtros devuelve todos', () => {
    expect(pipe.transform(lista, '', '').length).toBe(3);
  });

  it('filtra por rol', () => {
    expect(pipe.transform(lista, '', 'ALUMNO').map(u => u.nombre)).toEqual(['Luis', 'Rosa']);
  });

  it('filtra por texto en DNI o nombre, sin importar mayúsculas', () => {
    expect(pipe.transform(lista, '2222', '').map(u => u.nombre)).toEqual(['Luis']);
    expect(pipe.transform(lista, 'ROSA', '').map(u => u.nombre)).toEqual(['Rosa']);
  });

  it('combina texto y rol', () => {
    expect(pipe.transform(lista, 'ana', 'ALUMNO').length).toBe(0);
  });
});
