package pe.idat.notas.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Usuario tal como lo ve el administrador: datos de la tabla usuario más los de docente o alumno.
 * Nunca incluye la contraseña ni su hash.
 */
public record UsuarioResponse(
        Integer idUsuario,
        String dni,
        String nombre,
        String apellido,
        String email,
        Boolean estado,
        LocalDateTime fechaCreacion,
        Integer idRol,
        String nombreRol,
        Integer idDocente,
        String especialidad,
        String gradoAcademico,
        Integer idAlumno,
        String dniApoderado,
        LocalDate fechaNacimiento,
        String telefono) {
}
