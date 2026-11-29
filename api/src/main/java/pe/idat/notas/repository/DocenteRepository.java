package pe.idat.notas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.idat.notas.model.Docente;

import java.util.Optional;

public interface DocenteRepository extends JpaRepository<Docente, Integer> {

    Optional<Docente> findByUsuarioIdUsuario(Integer idUsuario);

    Optional<Docente> findByUsuarioDni(String dni);
}
