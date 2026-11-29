package pe.idat.notas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.idat.notas.model.Seccion;

public interface SeccionRepository extends JpaRepository<Seccion, Integer> {
}
