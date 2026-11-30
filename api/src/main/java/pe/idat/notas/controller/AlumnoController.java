package pe.idat.notas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.Alumno;
import pe.idat.notas.repository.AlumnoRepository;

import java.util.List;

/**
 * Consulta y edición de los datos propios del alumno (solo ADMIN).
 * El alumno se crea y se desactiva desde /api/usuarios, junto con su usuario.
 */
@RestController
@RequestMapping("/api/alumnos")
public class AlumnoController {

    private final AlumnoRepository alumnoRepository;

    public AlumnoController(AlumnoRepository alumnoRepository) {
        this.alumnoRepository = alumnoRepository;
    }

    @GetMapping
    public List<Alumno> listar() {
        return alumnoRepository.findAll();
    }

    @GetMapping("/{id}")
    public Alumno buscar(@PathVariable Integer id) {
        return obtener(id);
    }

    @PutMapping("/{id}")
    public Alumno actualizar(@PathVariable Integer id, @Valid @RequestBody Alumno datos) {
        Alumno alumno = obtener(id);
        alumno.setDniApoderado(datos.getDniApoderado());
        alumno.setTelefono(datos.getTelefono());
        alumno.setFechaNacimiento(datos.getFechaNacimiento());
        return alumnoRepository.save(alumno);
    }

    private Alumno obtener(Integer id) {
        return alumnoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Alumno no encontrado"));
    }
}
