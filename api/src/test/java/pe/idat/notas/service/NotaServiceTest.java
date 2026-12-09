package pe.idat.notas.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.dto.NotaRequest;
import pe.idat.notas.model.*;
import pe.idat.notas.repository.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class NotaServiceTest {

    private NotaCursoRepository notaRepository;
    private CursoRepository cursoRepository;
    private AlumnoRepository alumnoRepository;
    private DocenteRepository docenteRepository;
    private MatriculaRepository matriculaRepository;
    private AsignacionCursoRepository asignacionRepository;
    private NotaService notaService;
    private Curso curso;
    private Alumno alumno;

    private final Authentication docente = new UsernamePasswordAuthenticationToken(
            "20000001", null, List.of(new SimpleGrantedAuthority("ROLE_DOCENTE")));

    @BeforeEach
    void preparar() {
        notaRepository = mock(NotaCursoRepository.class);
        cursoRepository = mock(CursoRepository.class);
        alumnoRepository = mock(AlumnoRepository.class);
        docenteRepository = mock(DocenteRepository.class);
        matriculaRepository = mock(MatriculaRepository.class);
        asignacionRepository = mock(AsignacionCursoRepository.class);
        notaService = new NotaService(notaRepository, cursoRepository, alumnoRepository,
                docenteRepository, matriculaRepository, asignacionRepository);

        Seccion seccion = new Seccion();
        seccion.setIdSeccion(1);
        curso = new Curso();
        curso.setIdCurso(1);
        curso.setSeccion(seccion);
        alumno = new Alumno();
        alumno.setIdAlumno(1);
        Docente d = new Docente();
        d.setIdDocente(1);

        when(cursoRepository.findById(1)).thenReturn(Optional.of(curso));
        when(alumnoRepository.findById(1)).thenReturn(Optional.of(alumno));
        when(docenteRepository.findByUsuarioDni("20000001")).thenReturn(Optional.of(d));
        when(matriculaRepository.existsByAlumnoIdAlumnoAndSeccionIdSeccionAndEstadoTrue(1, 1)).thenReturn(true);
        when(notaRepository.save(any(NotaCurso.class))).thenAnswer(i -> i.getArgument(0));
    }

    private NotaRequest nota() {
        return new NotaRequest(1, 1, "Evaluación 3", new BigDecimal("16"), new BigDecimal("40"), 3);
    }

    @Test
    void registraLaTerceraNota() {
        when(asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(1, 1)).thenReturn(true);
        when(notaRepository.countByCursoIdCursoAndAlumnoIdAlumno(1, 1)).thenReturn(2L);

        NotaCurso guardada = notaService.registrar(nota(), docente);

        assertEquals("Evaluación 3", guardada.getNombreEvaluacion());
        verify(notaRepository).save(any(NotaCurso.class));
    }

    @Test
    void rechazaLaCuartaNota() {
        when(asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(1, 1)).thenReturn(true);
        when(notaRepository.countByCursoIdCursoAndAlumnoIdAlumno(1, 1)).thenReturn(3L);

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> notaService.registrar(nota(), docente));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        verify(notaRepository, never()).save(any());
    }

    @Test
    void rechazaUnCursoQueNoEsDelDocente() {
        when(asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(1, 1)).thenReturn(false);

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> notaService.registrar(nota(), docente));

        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
    }

    @Test
    void rechazaPonderacionQuePasaDeCien() {
        when(asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(1, 1)).thenReturn(true);
        when(notaRepository.countByCursoIdCursoAndAlumnoIdAlumno(1, 1)).thenReturn(2L);
        when(notaRepository.findByCursoIdCursoAndAlumnoIdAlumno(1, 1))
                .thenReturn(List.of(notaGuardada(10, "30", 1), notaGuardada(11, "40", 2)));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> notaService.registrar(nota(), docente));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertTrue(error.getReason().contains("Disponible: 30 %"));
        verify(notaRepository, never()).save(any());
    }

    @Test
    void alEditarNoCuentaLaPonderacionDeLaMismaNota() {
        when(asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(1, 1)).thenReturn(true);
        NotaCurso existente = notaGuardada(10, "60", 3);
        when(notaRepository.findById(10)).thenReturn(Optional.of(existente));
        when(notaRepository.findByCursoIdCursoAndAlumnoIdAlumno(1, 1))
                .thenReturn(List.of(existente, notaGuardada(11, "30", 1)));

        NotaCurso editada = notaService.actualizar(10, nota(), docente);

        assertEquals(0, new BigDecimal("40").compareTo(editada.getPonderacion()));
        assertEquals(3, editada.getNumeroEvaluacion());
    }

    @Test
    void rechazaUnNumeroDeEvaluacionOcupado() {
        when(asignacionRepository.existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(1, 1)).thenReturn(true);
        when(notaRepository.countByCursoIdCursoAndAlumnoIdAlumno(1, 1)).thenReturn(1L);
        when(notaRepository.findByCursoIdCursoAndAlumnoIdAlumno(1, 1))
                .thenReturn(List.of(notaGuardada(10, "30", 3)));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> notaService.registrar(nota(), docente));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertTrue(error.getReason().contains("evaluación 3"));
        verify(notaRepository, never()).save(any());
    }

    private NotaCurso notaGuardada(int id, String ponderacion, int numero) {
        NotaCurso n = new NotaCurso();
        n.setIdNota(id);
        n.setCurso(curso);
        n.setAlumno(alumno);
        n.setPonderacion(new BigDecimal(ponderacion));
        n.setNumeroEvaluacion(numero);
        return n;
    }
}
