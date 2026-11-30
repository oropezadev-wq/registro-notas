package pe.idat.notas.dto;

import jakarta.validation.constraints.NotBlank;

/** Datos que envía el formulario de login. */
public record LoginRequest(
        @NotBlank(message = "El DNI es obligatorio") String dni,
        @NotBlank(message = "La contraseña es obligatoria") String contrasena) {
}
