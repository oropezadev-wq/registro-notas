package pe.idat.notas.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.Alumno;
import pe.idat.notas.model.AsignacionCurso;
import pe.idat.notas.model.Curso;
import pe.idat.notas.model.Docente;
import pe.idat.notas.model.Matricula;
import pe.idat.notas.repository.AsignacionCursoRepository;
import pe.idat.notas.repository.CursoRepository;
import pe.idat.notas.repository.DocenteRepository;
import pe.idat.notas.repository.MatriculaRepository;

import java.util.List;

/** Consultas del docente que inició sesión: sus cursos y los alumnos de cada curso. */
@RestController
@RequestMapping("/api/docente")
public class PortalDocenteController {

    private final DocenteRepository docenteRepository;
    private final AsignacionCursoRepository asignacionRepository;
    private final CursoRepository cursoRepository;
    private final MatriculaRepository matriculaRepository;

    public PortalDocenteController(DocenteRepository docenteRepository, AsignacionCursoRepository asignacionRepository,
                                   CursoRepository cursoRepository, MatriculaRepository matriculaRepository) {
        this.docenteRepository = docenteRepository;
        this.asignacionRepository = asignacionRepository;
        this.cursoRepository = cursoRepository;
        this.matriculaRepository = matriculaRepository;
    }

    @GetMapping("/cursos")
    public List<Curso> misCursos(Authentication sesion) {
        Docente docente = docenteDeLaSesion(sesion);
        return asignacionRepository.findByDocenteIdDocenteAndEstadoTrue(docente.getIdDocente()).stream()
                .map(AsignacionCurso::getCurso)
                .filter(curso -> Boolean.TRUE.equals(curso.getEstado())) // un curso desactivado ya no se califica
                .toList();
    }

    @GetMapping("/cursos/{idCurso}/alumnos")
    public List<Alumno> alumnosDelCurso(@PathVariable Integer idCurso, Authentication sesion) {
        Docente docente = docenteDeLaSesion(sesion);
        if (!asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(docente.getIdDocente(), idCurso)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "El curso no está asignado a este docente");
        }
        Curso curso = cursoRepository.findById(idCurso)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso no encontrado"));
        return matriculaRepository.findBySeccionIdSeccionAndEstadoTrue(curso.getSeccion().getIdSeccion()).stream()
                .map(Matricula::getAlumno)
                .toList();
    }

    private Docente docenteDeLaSesion(Authentication sesion) {
        return docenteRepository.findByUsuarioDni(sesion.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "El usuario no es docente"));
    }
}
