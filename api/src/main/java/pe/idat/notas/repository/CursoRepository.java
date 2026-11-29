package pe.idat.notas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.idat.notas.model.Curso;

import java.util.List;

public interface CursoRepository extends JpaRepository<Curso, Integer> {

    List<Curso> findBySeccionIdSeccionAndEstadoTrue(Integer idSeccion);
}
