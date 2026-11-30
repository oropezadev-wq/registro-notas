package pe.idat.notas.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pe.idat.notas.model.Usuario;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {

    Optional<Usuario> findByDni(String dni);

    boolean existsByDni(String dni);

    boolean existsByEmail(String email);
}
