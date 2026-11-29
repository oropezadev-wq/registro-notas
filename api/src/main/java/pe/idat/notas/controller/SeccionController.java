package pe.idat.notas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.Seccion;
import pe.idat.notas.repository.SeccionRepository;

import java.util.List;

@RestController
@RequestMapping("/api/secciones")
public class SeccionController {

    private final SeccionRepository seccionRepository;

    public SeccionController(SeccionRepository seccionRepository) {
        this.seccionRepository = seccionRepository;
    }

    @GetMapping
    public List<Seccion> listar() {
        return seccionRepository.findAll();
    }

    @GetMapping("/{id}")
    public Seccion buscar(@PathVariable Integer id) {
        return obtener(id);
    }

    @PostMapping
    public ResponseEntity<Seccion> crear(@Valid @RequestBody Seccion seccion) {
        seccion.setIdSeccion(null);
        return ResponseEntity.status(HttpStatus.CREATED).body(seccionRepository.save(seccion));
    }

    @PutMapping("/{id}")
    public Seccion actualizar(@PathVariable Integer id, @Valid @RequestBody Seccion datos) {
        Seccion seccion = obtener(id);
        seccion.setNombreSeccion(datos.getNombreSeccion());
        seccion.setPeriodoAcademico(datos.getPeriodoAcademico());
        seccion.setCapacidadMaxima(datos.getCapacidadMaxima());
        if (datos.getEstado() != null) {
            seccion.setEstado(datos.getEstado());
        }
        return seccionRepository.save(seccion);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        seccionRepository.delete(obtener(id));
        seccionRepository.flush();
        return ResponseEntity.noContent().build();
    }

    private Seccion obtener(Integer id) {
        return seccionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sección no encontrada"));
    }
}
