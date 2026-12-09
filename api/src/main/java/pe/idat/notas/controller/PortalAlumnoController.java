package pe.idat.notas.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.Alumno;
import pe.idat.notas.model.Curso;
import pe.idat.notas.model.NotaCurso;
import pe.idat.notas.repository.AlumnoRepository;
import pe.idat.notas.repository.CursoRepository;
import pe.idat.notas.repository.MatriculaRepository;
import pe.idat.notas.repository.NotaCursoRepository;

import java.util.List;

/** Consultas del alumno que inició sesión: sus cursos y sus notas. */
@RestController
@RequestMapping("/api/alumno")
public class PortalAlumnoController {

    private final AlumnoRepository alumnoRepository;
    private final MatriculaRepository matriculaRepository;
    private final CursoRepository cursoRepository;
    private final NotaCursoRepository notaRepository;

    public PortalAlumnoController(AlumnoRepository alumnoRepository, MatriculaRepository matriculaRepository,
                                  CursoRepository cursoRepository, NotaCursoRepository notaRepository) {
        this.alumnoRepository = alumnoRepository;
        this.matriculaRepository = matriculaRepository;
        this.cursoRepository = cursoRepository;
        this.notaRepository = notaRepository;
    }

    /** Cursos activos de las secciones donde el alumno tiene matrícula activa. */
    @GetMapping("/cursos")
    public List<Curso> misCursos(Authentication sesion) {
        Alumno alumno = alumnoDeLaSesion(sesion);
        return matriculaRepository.findByAlumnoIdAlumnoAndEstadoTrue(alumno.getIdAlumno()).stream()
                .flatMap(m -> cursoRepository.findBySeccionIdSeccionAndEstadoTrue(m.getSeccion().getIdSeccion()).stream())
                .toList();
    }

    @GetMapping("/notas")
    public List<NotaCurso> misNotas(Authentication sesion) {
        Alumno alumno = alumnoDeLaSesion(sesion);
        return notaRepository.findByAlumnoIdAlumnoOrderByCursoIdCursoAscNumeroEvaluacionAsc(alumno.getIdAlumno());
    }

    private Alumno alumnoDeLaSesion(Authentication sesion) {
        return alumnoRepository.findByUsuarioDni(sesion.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "El usuario no es alumno"));
    }
}
