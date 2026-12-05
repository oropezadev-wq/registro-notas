package pe.idat.notas.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;

/** Sección o aula de un periodo académico (por ejemplo, 4to A 2026-II). */
@Entity
@Table(name = "seccion")
public class Seccion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_seccion")
    private Integer idSeccion;

    @NotBlank(message = "El nombre de la sección es obligatorio")
    @Size(max = 50)
    @Column(name = "nombre_seccion")
    private String nombreSeccion;

    @NotBlank(message = "El periodo académico es obligatorio")
    @Pattern(regexp = "\\d{4}-(I|II|III)", message = "El periodo debe tener el formato 2026-I, 2026-II o 2026-III")
    @Size(max = 20)
    @Column(name = "periodo_academico")
    private String periodoAcademico;

    @NotNull(message = "La capacidad máxima es obligatoria")
    @Min(value = 1, message = "La capacidad mínima es 1")
    @Max(value = 60, message = "La capacidad máxima es 60")
    @Column(name = "capacidad_maxima")
    private Integer capacidadMaxima;

    @Column(name = "estado")
    private Boolean estado;

    @PrePersist
    public void antesDeGuardar() {
        if (estado == null) {
            estado = true;
        }
    }

    public Integer getIdSeccion() {
        return idSeccion;
    }

    public void setIdSeccion(Integer idSeccion) {
        this.idSeccion = idSeccion;
    }

    public String getNombreSeccion() {
        return nombreSeccion;
    }

    public void setNombreSeccion(String nombreSeccion) {
        this.nombreSeccion = nombreSeccion;
    }

    public String getPeriodoAcademico() {
        return periodoAcademico;
    }

    public void setPeriodoAcademico(String periodoAcademico) {
        this.periodoAcademico = periodoAcademico;
    }

    public Integer getCapacidadMaxima() {
        return capacidadMaxima;
    }

    public void setCapacidadMaxima(Integer capacidadMaxima) {
        this.capacidadMaxima = capacidadMaxima;
    }

    public Boolean getEstado() {
        return estado;
    }

    public void setEstado(Boolean estado) {
        this.estado = estado;
    }
}
