import { Pipe, PipeTransform } from '@angular/core';
import { Usuario } from '../../core/models/usuario.model';

/**
 * Filtra la tabla de usuarios por texto (DNI, nombre, apellido o correo) y por rol.
 * Uso: @for (u of usuarios() | filtroUsuarios: texto : rol; track u.idUsuario)
 */
@Pipe({ name: 'filtroUsuarios' })
export class FiltroUsuariosPipe implements PipeTransform {
  transform(usuarios: Usuario[], texto: string, rol: string): Usuario[] {
    const buscado = texto.trim().toLowerCase();
    return usuarios.filter(u => {
      const coincideRol = !rol || u.nombreRol === rol;
      const coincideTexto = !buscado ||
        `${u.dni} ${u.nombre} ${u.apellido} ${u.email}`.toLowerCase().includes(buscado);
      return coincideRol && coincideTexto;
    });
  }
}
