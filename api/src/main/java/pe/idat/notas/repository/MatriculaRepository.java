package pe.idat.notas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.idat.notas.model.Matricula;

import java.util.List;

public interface MatriculaRepository extends JpaRepository<Matricula, Integer> {

    List<Matricula> findBySeccionIdSeccionAndEstadoTrue(Integer idSeccion);

    List<Matricula> findByAlumnoIdAlumnoAndEstadoTrue(Integer idAlumno);

    boolean existsByAlumnoIdAlumnoAndSeccionIdSeccionAndEstadoTrue(Integer idAlumno, Integer idSeccion);

    long countBySeccionIdSeccionAndEstadoTrue(Integer idSeccion);
}
