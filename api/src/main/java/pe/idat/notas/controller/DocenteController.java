package pe.idat.notas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.Docente;
import pe.idat.notas.repository.DocenteRepository;

import java.util.List;

/**
 * Consulta y edición de los datos propios del docente (solo ADMIN).
 * El docente se crea y se desactiva desde /api/usuarios, junto con su usuario.
 */
@RestController
@RequestMapping("/api/docentes")
public class DocenteController {

    private final DocenteRepository docenteRepository;

    public DocenteController(DocenteRepository docenteRepository) {
        this.docenteRepository = docenteRepository;
    }

    @GetMapping
    public List<Docente> listar() {
        return docenteRepository.findAll();
    }

    @GetMapping("/{id}")
    public Docente buscar(@PathVariable Integer id) {
        return obtener(id);
    }

    @PutMapping("/{id}")
    public Docente actualizar(@PathVariable Integer id, @Valid @RequestBody Docente datos) {
        Docente docente = obtener(id);
        docente.setEspecialidad(datos.getEspecialidad());
        docente.setGradoAcademico(datos.getGradoAcademico());
        docente.setTelefono(datos.getTelefono());
        return docenteRepository.save(docente);
    }

    private Docente obtener(Integer id) {
        return docenteRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Docente no encontrado"));
    }
}
