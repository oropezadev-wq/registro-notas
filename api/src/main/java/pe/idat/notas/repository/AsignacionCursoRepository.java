package pe.idat.notas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.idat.notas.model.AsignacionCurso;

import java.util.List;

public interface AsignacionCursoRepository extends JpaRepository<AsignacionCurso, Integer> {

    List<AsignacionCurso> findByDocenteIdDocenteAndEstadoTrue(Integer idDocente);

    boolean existsByDocenteIdDocenteAndCursoIdCursoAndEstadoTrue(Integer idDocente, Integer idCurso);
}
