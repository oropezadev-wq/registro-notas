package pe.idat.notas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.idat.notas.model.NotaCurso;

import java.util.List;

public interface NotaCursoRepository extends JpaRepository<NotaCurso, Integer> {

    List<NotaCurso> findByCursoIdCursoOrderByAlumnoIdAlumnoAscNumeroEvaluacionAsc(Integer idCurso);

    List<NotaCurso> findByAlumnoIdAlumnoOrderByCursoIdCursoAscNumeroEvaluacionAsc(Integer idAlumno);

    long countByCursoIdCursoAndAlumnoIdAlumno(Integer idCurso, Integer idAlumno);

    List<NotaCurso> findByCursoIdCursoAndAlumnoIdAlumno(Integer idCurso, Integer idAlumno);
}
