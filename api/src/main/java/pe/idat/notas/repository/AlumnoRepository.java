package pe.idat.notas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.idat.notas.model.Alumno;

import java.util.Optional;

public interface AlumnoRepository extends JpaRepository<Alumno, Integer> {

    Optional<Alumno> findByUsuarioIdUsuario(Integer idUsuario);

    Optional<Alumno> findByUsuarioDni(String dni);
}
