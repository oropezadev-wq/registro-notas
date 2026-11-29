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
        Curso curso = new Curso();
        curso.setIdCurso(1);
        curso.setSeccion(seccion);
        Alumno alumno = new Alumno();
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
        return new NotaRequest(1, 1, "Evaluación 3", new BigDecimal("16"), new BigDecimal("40"));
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
}
