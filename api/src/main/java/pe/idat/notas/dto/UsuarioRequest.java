package pe.idat.notas.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

/**
 * Datos del formulario de usuarios del administrador.
 * Según el rol se usan además los datos de docente (especialidad, grado, teléfono)
 * o de alumno (DNI del apoderado, teléfono, fecha de nacimiento).
 * La contraseña es obligatoria al crear; al editar, si llega vacía se mantiene la anterior.
 */
public record UsuarioRequest(
        @NotBlank(message = "El DNI es obligatorio")
        @Pattern(regexp = "\\d{8}", message = "El DNI debe tener 8 dígitos") String dni,

        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 100, message = "El nombre admite hasta 100 caracteres") String nombre,

        @NotBlank(message = "El apellido es obligatorio")
        @Size(max = 100, message = "El apellido admite hasta 100 caracteres") String apellido,

        @NotBlank(message = "El correo es obligatorio")
        @Email(message = "El correo no es válido")
        @Size(max = 150, message = "El correo admite hasta 150 caracteres") String email,

        @Size(min = 6, message = "La contraseña debe tener al menos 6 caracteres") String password,

        Boolean estado,

        @NotNull(message = "El rol es obligatorio") Integer idRol,

        @Size(max = 150) String especialidad,
        @Size(max = 100) String gradoAcademico,
        @Pattern(regexp = "^$|\\d{9}", message = "El teléfono debe tener 9 dígitos") String telefono,
        @Pattern(regexp = "^$|\\d{8}", message = "El DNI del apoderado debe tener 8 dígitos") String dniApoderado,
        @Past(message = "La fecha de nacimiento debe ser pasada") LocalDate fechaNacimiento) {
}
