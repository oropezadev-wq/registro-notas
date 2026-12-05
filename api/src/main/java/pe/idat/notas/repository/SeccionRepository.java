package pe.idat.notas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.idat.notas.model.Seccion;

public interface SeccionRepository extends JpaRepository<Seccion, Integer> {

    /** Para no repetir una sección con el mismo nombre en el mismo periodo. */
    boolean existsByNombreSeccionIgnoreCaseAndPeriodoAcademico(String nombreSeccion, String periodoAcademico);

    boolean existsByNombreSeccionIgnoreCaseAndPeriodoAcademicoAndIdSeccionNot(String nombreSeccion,
                                                                             String periodoAcademico, Integer idSeccion);
}
