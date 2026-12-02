package pe.idat.notas.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.AsignacionCurso;
import pe.idat.notas.model.Curso;
import pe.idat.notas.model.Docente;
import pe.idat.notas.repository.AsignacionCursoRepository;
import pe.idat.notas.repository.CursoRepository;
import pe.idat.notas.repository.DocenteRepository;

import java.util.List;

/** Asignación de docentes a cursos. JSON: {"docente": {"idDocente": 1}, "curso": {"idCurso": 1}}. */
@RestController
@RequestMapping("/api/asignaciones")
public class AsignacionCursoController {

    private final AsignacionCursoRepository asignacionRepository;
    private final DocenteRepository docenteRepository;
    private final CursoRepository cursoRepository;

    public AsignacionCursoController(AsignacionCursoRepository asignacionRepository,
                                     DocenteRepository docenteRepository, CursoRepository cursoRepository) {
        this.asignacionRepository = asignacionRepository;
        this.docenteRepository = docenteRepository;
        this.cursoRepository = cursoRepository;
    }

    @GetMapping
    public List<AsignacionCurso> listar() {
        return asignacionRepository.findAll();
    }

    @GetMapping("/{id}")
    public AsignacionCurso buscar(@PathVariable Integer id) {
        return obtener(id);
    }

    @PostMapping
    public ResponseEntity<AsignacionCurso> crear(@RequestBody AsignacionCurso asignacion) {
        Docente docente = obtenerDocente(asignacion.getDocente());
        Curso curso = obtenerCurso(asignacion.getCurso());
        if (asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(docente.getIdDocente(), curso.getIdCurso())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El docente ya tiene asignado ese curso");
        }
        asignacion.setIdAsignacion(null);
        asignacion.setFechaAsignacion(null);
        asignacion.setDocente(docente);
        asignacion.setCurso(curso);
        return ResponseEntity.status(HttpStatus.CREATED).body(asignacionRepository.save(asignacion));
    }

    @PutMapping("/{id}")
    public AsignacionCurso actualizar(@PathVariable Integer id, @RequestBody AsignacionCurso datos) {
        AsignacionCurso asignacion = obtener(id);
        Docente docente = obtenerDocente(datos.getDocente());
        Curso curso = obtenerCurso(datos.getCurso());
        boolean quedaActiva = datos.getEstado() != null ? datos.getEstado() : Boolean.TRUE.equals(asignacion.getEstado());
        boolean cambiaDocenteOCurso = !docente.getIdDocente().equals(asignacion.getDocente().getIdDocente())
                || !curso.getIdCurso().equals(asignacion.getCurso().getIdCurso());
        // Al reactivar o mover la asignación no puede quedar repetida con otra activa.
        if (quedaActiva && (cambiaDocenteOCurso || !Boolean.TRUE.equals(asignacion.getEstado()))
                && asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(docente.getIdDocente(), curso.getIdCurso())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El docente ya tiene asignado ese curso");
        }
        asignacion.setDocente(docente);
        asignacion.setCurso(curso);
        if (datos.getEstado() != null) {
            asignacion.setEstado(datos.getEstado());
        }
        return asignacionRepository.save(asignacion);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        asignacionRepository.delete(obtener(id));
        asignacionRepository.flush();
        return ResponseEntity.noContent().build();
    }

    private AsignacionCurso obtener(Integer id) {
        return asignacionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Asignación no encontrada"));
    }

    private Docente obtenerDocente(Docente docente) {
        if (docente == null || docente.getIdDocente() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El docente es obligatorio");
        }
        return docenteRepository.findById(docente.getIdDocente())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El docente no existe"));
    }

    private Curso obtenerCurso(Curso curso) {
        if (curso == null || curso.getIdCurso() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El curso es obligatorio");
        }
        return cursoRepository.findById(curso.getIdCurso())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El curso no existe"));
    }
}
