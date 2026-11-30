package pe.idat.notas.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

/** Datos para registrar o editar una nota. La calificación va de 0 a 20 y la ponderación es un %. */
public record NotaRequest(
        @NotNull(message = "El curso es obligatorio") Integer idCurso,
        @NotNull(message = "El alumno es obligatorio") Integer idAlumno,

        @NotBlank(message = "El nombre de la evaluación es obligatorio")
        @Size(max = 100, message = "El nombre de la evaluación admite hasta 100 caracteres") String nombreEvaluacion,

        @NotNull(message = "La calificación es obligatoria")
        @DecimalMin(value = "0", message = "La calificación mínima es 0")
        @DecimalMax(value = "20", message = "La calificación máxima es 20") BigDecimal calificacion,

        @NotNull(message = "La ponderación es obligatoria")
        @DecimalMin(value = "1", message = "La ponderación mínima es 1 %")
        @DecimalMax(value = "100", message = "La ponderación máxima es 100 %") BigDecimal ponderacion) {
}
