package pe.idat.notas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.Alumno;
import pe.idat.notas.model.Curso;
import pe.idat.notas.model.Matricula;
import pe.idat.notas.model.Seccion;
import pe.idat.notas.repository.CursoRepository;
import pe.idat.notas.repository.MatriculaRepository;
import pe.idat.notas.repository.SeccionRepository;

import java.util.List;

/** Mantenimiento de cursos. El JSON trae la sección así: "seccion": {"idSeccion": 1}. */
@RestController
@RequestMapping("/api/cursos")
public class CursoController {

    private final CursoRepository cursoRepository;
    private final SeccionRepository seccionRepository;
    private final MatriculaRepository matriculaRepository;

    public CursoController(CursoRepository cursoRepository, SeccionRepository seccionRepository,
                           MatriculaRepository matriculaRepository) {
        this.cursoRepository = cursoRepository;
        this.seccionRepository = seccionRepository;
        this.matriculaRepository = matriculaRepository;
    }

    @GetMapping
    public List<Curso> listar() {
        return cursoRepository.findAll();
    }

    @GetMapping("/{id}")
    public Curso buscar(@PathVariable Integer id) {
        return obtener(id);
    }

    /** Alumnos matriculados en la sección del curso: el administrador los usa para registrar notas. */
    @GetMapping("/{id}/alumnos")
    public List<Alumno> alumnosDelCurso(@PathVariable Integer id) {
        Curso curso = obtener(id);
        return matriculaRepository.findBySeccionIdSeccionAndEstadoTrue(curso.getSeccion().getIdSeccion()).stream()
                .map(Matricula::getAlumno)
                .toList();
    }

    @PostMapping
    public ResponseEntity<Curso> crear(@Valid @RequestBody Curso curso) {
        curso.setIdCurso(null);
        curso.setFechaCreacion(null);
        curso.setSeccion(obtenerSeccion(curso.getSeccion()));
        return ResponseEntity.status(HttpStatus.CREATED).body(cursoRepository.save(curso));
    }

    @PutMapping("/{id}")
    public Curso actualizar(@PathVariable Integer id, @Valid @RequestBody Curso datos) {
        Curso curso = obtener(id);
        curso.setNombre(datos.getNombre());
        curso.setDescripcion(datos.getDescripcion());
        curso.setSeccion(obtenerSeccion(datos.getSeccion()));
        if (datos.getEstado() != null) {
            curso.setEstado(datos.getEstado());
        }
        return cursoRepository.save(curso);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        cursoRepository.delete(obtener(id));
        cursoRepository.flush();
        return ResponseEntity.noContent().build();
    }

    private Curso obtener(Integer id) {
        return cursoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso no encontrado"));
    }

    private Seccion obtenerSeccion(Seccion seccion) {
        if (seccion == null || seccion.getIdSeccion() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La sección es obligatoria");
        }
        return seccionRepository.findById(seccion.getIdSeccion())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "La sección no existe"));
    }
}
