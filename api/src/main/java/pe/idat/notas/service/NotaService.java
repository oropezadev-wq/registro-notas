package pe.idat.notas.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.dto.NotaRequest;
import pe.idat.notas.model.Alumno;
import pe.idat.notas.model.Curso;
import pe.idat.notas.model.Docente;
import pe.idat.notas.model.NotaCurso;
import pe.idat.notas.repository.*;

import java.math.BigDecimal;
import java.util.List;

/**
 * Reglas de las notas:
 * - Cada alumno tiene como máximo 3 notas por curso.
 * - La suma de las ponderaciones de un alumno en un curso no pasa de 100 %.
 * - Cada nota ocupa un número de evaluación (1, 2 o 3) que no se repite para el mismo alumno y curso;
 *   así, al borrar la evaluación 1, las evaluaciones 2 y 3 siguen en su lugar.
 * - El alumno debe estar matriculado en la sección del curso.
 * - El docente solo registra, edita o elimina notas de los cursos que tiene asignados.
 *   El administrador puede hacerlo en cualquier curso.
 */
@Service
public class NotaService {

    public static final int MAXIMO_NOTAS_POR_CURSO = 3;
    public static final BigDecimal PONDERACION_TOTAL = new BigDecimal("100");

    private final NotaCursoRepository notaRepository;
    private final CursoRepository cursoRepository;
    private final AlumnoRepository alumnoRepository;
    private final DocenteRepository docenteRepository;
    private final MatriculaRepository matriculaRepository;
    private final AsignacionCursoRepository asignacionRepository;

    public NotaService(NotaCursoRepository notaRepository, CursoRepository cursoRepository,
                       AlumnoRepository alumnoRepository, DocenteRepository docenteRepository,
                       MatriculaRepository matriculaRepository, AsignacionCursoRepository asignacionRepository) {
        this.notaRepository = notaRepository;
        this.cursoRepository = cursoRepository;
        this.alumnoRepository = alumnoRepository;
        this.docenteRepository = docenteRepository;
        this.matriculaRepository = matriculaRepository;
        this.asignacionRepository = asignacionRepository;
    }

    public List<NotaCurso> listarPorCurso(Integer idCurso, Authentication sesion) {
        validarAccesoAlCurso(idCurso, sesion);
        return notaRepository.findByCursoIdCursoOrderByAlumnoIdAlumnoAscNumeroEvaluacionAsc(idCurso);
    }

    public NotaCurso registrar(NotaRequest datos, Authentication sesion) {
        validarAccesoAlCurso(datos.idCurso(), sesion);
        Curso curso = obtenerCurso(datos.idCurso());
        Alumno alumno = alumnoRepository.findById(datos.idAlumno())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El alumno no existe"));

        boolean matriculado = matriculaRepository.existsByAlumnoIdAlumnoAndSeccionIdSeccionAndEstadoTrue(
                alumno.getIdAlumno(), curso.getSeccion().getIdSeccion());
        if (!matriculado) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El alumno no está matriculado en la sección del curso");
        }
        long cantidad = notaRepository.countByCursoIdCursoAndAlumnoIdAlumno(curso.getIdCurso(), alumno.getIdAlumno());
        if (cantidad >= MAXIMO_NOTAS_POR_CURSO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El alumno ya tiene " + MAXIMO_NOTAS_POR_CURSO + " notas en este curso (máximo permitido)");
        }

        validarNumeroLibre(curso.getIdCurso(), alumno.getIdAlumno(), null, datos.numeroEvaluacion());
        validarPonderacion(curso.getIdCurso(), alumno.getIdAlumno(), null, datos.ponderacion());
        NotaCurso nota = new NotaCurso();
        nota.setCurso(curso);
        nota.setAlumno(alumno);
        copiarDatos(datos, nota);
        return notaRepository.save(nota);
    }

    /** Al editar cambian la evaluación (nombre y número), la calificación y la ponderación; el curso y el alumno se mantienen. */
    public NotaCurso actualizar(Integer idNota, NotaRequest datos, Authentication sesion) {
        NotaCurso nota = obtenerNota(idNota);
        validarAccesoAlCurso(nota.getCurso().getIdCurso(), sesion);
        validarNumeroLibre(nota.getCurso().getIdCurso(), nota.getAlumno().getIdAlumno(), nota.getIdNota(), datos.numeroEvaluacion());
        validarPonderacion(nota.getCurso().getIdCurso(), nota.getAlumno().getIdAlumno(), nota.getIdNota(), datos.ponderacion());
        copiarDatos(datos, nota);
        return notaRepository.save(nota);
    }

    public void eliminar(Integer idNota, Authentication sesion) {
        NotaCurso nota = obtenerNota(idNota);
        validarAccesoAlCurso(nota.getCurso().getIdCurso(), sesion);
        notaRepository.delete(nota);
    }

    private void copiarDatos(NotaRequest datos, NotaCurso nota) {
        nota.setNombreEvaluacion(datos.nombreEvaluacion().trim());
        nota.setCalificacion(datos.calificacion());
        nota.setPonderacion(datos.ponderacion());
        nota.setNumeroEvaluacion(datos.numeroEvaluacion());
    }

    /** El alumno no puede tener dos notas con el mismo número de evaluación en un curso. */
    private void validarNumeroLibre(Integer idCurso, Integer idAlumno, Integer idNotaEditada, Integer numero) {
        boolean ocupado = notaRepository.findByCursoIdCursoAndAlumnoIdAlumno(idCurso, idAlumno).stream()
                .anyMatch(n -> !n.getIdNota().equals(idNotaEditada) && numero.equals(n.getNumeroEvaluacion()));
        if (ocupado) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El alumno ya tiene nota en la evaluación " + numero);
        }
    }

    /** Suma las ponderaciones del alumno en el curso (sin la nota que se edita) más la nueva. */
    private void validarPonderacion(Integer idCurso, Integer idAlumno, Integer idNotaEditada, BigDecimal nueva) {
        BigDecimal usada = notaRepository.findByCursoIdCursoAndAlumnoIdAlumno(idCurso, idAlumno).stream()
                .filter(n -> !n.getIdNota().equals(idNotaEditada))
                .map(NotaCurso::getPonderacion)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (usada.add(nueva).compareTo(PONDERACION_TOTAL) > 0) {
            BigDecimal disponible = PONDERACION_TOTAL.subtract(usada).stripTrailingZeros();
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La suma de ponderaciones pasaría de 100 %. Disponible: " + disponible.toPlainString() + " %");
        }
    }

    private void validarAccesoAlCurso(Integer idCurso, Authentication sesion) {
        obtenerCurso(idCurso);
        boolean esAdmin = sesion.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_" + UsuarioService.ROL_ADMIN));
        if (esAdmin) {
            return;
        }
        Docente docente = docenteRepository.findByUsuarioDni(sesion.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "El usuario no es docente"));
        if (!asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(docente.getIdDocente(), idCurso)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "El curso no está asignado a este docente");
        }
    }

    private Curso obtenerCurso(Integer idCurso) {
        return cursoRepository.findById(idCurso)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso no encontrado"));
    }

    private NotaCurso obtenerNota(Integer idNota) {
        return notaRepository.findById(idNota)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Nota no encontrada"));
    }
}
