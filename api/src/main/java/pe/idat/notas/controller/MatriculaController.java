package pe.idat.notas.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.Alumno;
import pe.idat.notas.model.Matricula;
import pe.idat.notas.model.Seccion;
import pe.idat.notas.repository.AlumnoRepository;
import pe.idat.notas.repository.MatriculaRepository;
import pe.idat.notas.repository.SeccionRepository;

import java.util.List;

/**
 * Matrículas de alumnos en secciones.
 * JSON: {"alumno": {"idAlumno": 1}, "seccion": {"idSeccion": 1}, "fechaMatricula": "2026-08-03"}.
 * No deja matricular dos veces al alumno en la misma sección ni pasar la capacidad máxima.
 */
@RestController
@RequestMapping("/api/matriculas")
public class MatriculaController {

    private final MatriculaRepository matriculaRepository;
    private final AlumnoRepository alumnoRepository;
    private final SeccionRepository seccionRepository;

    public MatriculaController(MatriculaRepository matriculaRepository, AlumnoRepository alumnoRepository,
                               SeccionRepository seccionRepository) {
        this.matriculaRepository = matriculaRepository;
        this.alumnoRepository = alumnoRepository;
        this.seccionRepository = seccionRepository;
    }

    @GetMapping
    public List<Matricula> listar() {
        return matriculaRepository.findAll();
    }

    @GetMapping("/{id}")
    public Matricula buscar(@PathVariable Integer id) {
        return obtener(id);
    }

    @PostMapping
    public ResponseEntity<Matricula> crear(@RequestBody Matricula matricula) {
        Alumno alumno = obtenerAlumno(matricula.getAlumno());
        Seccion seccion = obtenerSeccion(matricula.getSeccion());
        if (matriculaRepository.existsByAlumnoIdAlumnoAndSeccionIdSeccionAndEstadoTrue(alumno.getIdAlumno(), seccion.getIdSeccion())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El alumno ya está matriculado en esa sección");
        }
        if (matriculaRepository.countBySeccionIdSeccionAndEstadoTrue(seccion.getIdSeccion()) >= seccion.getCapacidadMaxima()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La sección ya llegó a su capacidad máxima");
        }
        matricula.setIdMatricula(null);
        matricula.setAlumno(alumno);
        matricula.setSeccion(seccion);
        return ResponseEntity.status(HttpStatus.CREATED).body(matriculaRepository.save(matricula));
    }

    /** Al editar solo cambian la fecha y el estado (activa o retirada). Reactivar revisa duplicados y capacidad. */
    @PutMapping("/{id}")
    public Matricula actualizar(@PathVariable Integer id, @RequestBody Matricula datos) {
        Matricula matricula = obtener(id);
        if (datos.getFechaMatricula() != null) {
            matricula.setFechaMatricula(datos.getFechaMatricula());
        }
        if (datos.getEstado() != null) {
            if (datos.getEstado() && !Boolean.TRUE.equals(matricula.getEstado())) {
                validarReactivacion(matricula);
            }
            matricula.setEstado(datos.getEstado());
        }
        return matriculaRepository.save(matricula);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        matriculaRepository.delete(obtener(id));
        matriculaRepository.flush();
        return ResponseEntity.noContent().build();
    }

    /** Reactivar una matrícula retirada pasa por los mismos controles que matricular. */
    private void validarReactivacion(Matricula matricula) {
        Seccion seccion = matricula.getSeccion();
        if (matriculaRepository.existsByAlumnoIdAlumnoAndSeccionIdSeccionAndEstadoTrue(
                matricula.getAlumno().getIdAlumno(), seccion.getIdSeccion())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El alumno ya está matriculado en esa sección");
        }
        if (matriculaRepository.countBySeccionIdSeccionAndEstadoTrue(seccion.getIdSeccion()) >= seccion.getCapacidadMaxima()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La sección ya llegó a su capacidad máxima");
        }
    }

    private Matricula obtener(Integer id) {
        return matriculaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Matrícula no encontrada"));
    }

    private Alumno obtenerAlumno(Alumno alumno) {
        if (alumno == null || alumno.getIdAlumno() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El alumno es obligatorio");
        }
        return alumnoRepository.findById(alumno.getIdAlumno())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El alumno no existe"));
    }

    private Seccion obtenerSeccion(Seccion seccion) {
        if (seccion == null || seccion.getIdSeccion() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La sección es obligatoria");
        }
        return seccionRepository.findById(seccion.getIdSeccion())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "La sección no existe"));
    }
}
