package pe.idat.notas.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;

/** Datos propios del docente; se enlaza con su usuario. */
@Entity
@Table(name = "docente")
public class Docente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_docente")
    private Integer idDocente;

    @OneToOne
    @JoinColumn(name = "id_usuario")
    private Usuario usuario;

    @Size(max = 150)
    @Column(name = "especialidad")
    private String especialidad;

    @Size(max = 100)
    @Column(name = "grado_academico")
    private String gradoAcademico;

    @Size(max = 20)
    @Column(name = "telefono")
    private String telefono;

    public Integer getIdDocente() {
        return idDocente;
    }

    public void setIdDocente(Integer idDocente) {
        this.idDocente = idDocente;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public String getEspecialidad() {
        return especialidad;
    }

    public void setEspecialidad(String especialidad) {
        this.especialidad = especialidad;
    }

    public String getGradoAcademico() {
        return gradoAcademico;
    }

    public void setGradoAcademico(String gradoAcademico) {
        this.gradoAcademico = gradoAcademico;
    }

    public String getTelefono() {
        return telefono;
    }

    public void setTelefono(String telefono) {
        this.telefono = telefono;
    }
}
