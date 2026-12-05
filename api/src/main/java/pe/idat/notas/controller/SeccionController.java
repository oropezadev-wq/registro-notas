package pe.idat.notas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.Seccion;
import pe.idat.notas.repository.MatriculaRepository;
import pe.idat.notas.repository.SeccionRepository;

import java.util.List;

@RestController
@RequestMapping("/api/secciones")
public class SeccionController {

    private final SeccionRepository seccionRepository;
    private final MatriculaRepository matriculaRepository;

    public SeccionController(SeccionRepository seccionRepository, MatriculaRepository matriculaRepository) {
        this.seccionRepository = seccionRepository;
        this.matriculaRepository = matriculaRepository;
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
        if (seccionRepository.existsByNombreSeccionIgnoreCaseAndPeriodoAcademico(
                seccion.getNombreSeccion().trim(), seccion.getPeriodoAcademico())) {
            throw repetida(seccion);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(seccionRepository.save(seccion));
    }

    @PutMapping("/{id}")
    public Seccion actualizar(@PathVariable Integer id, @Valid @RequestBody Seccion datos) {
        Seccion seccion = obtener(id);
        if (seccionRepository.existsByNombreSeccionIgnoreCaseAndPeriodoAcademicoAndIdSeccionNot(
                datos.getNombreSeccion().trim(), datos.getPeriodoAcademico(), id)) {
            throw repetida(datos);
        }
        // La capacidad no puede quedar por debajo de los alumnos que ya están matriculados.
        if (datos.getCapacidadMaxima() < matriculaRepository.countBySeccionIdSeccionAndEstadoTrue(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La capacidad no puede ser menor que los alumnos matriculados en la sección");
        }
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

    private ResponseStatusException repetida(Seccion seccion) {
        return new ResponseStatusException(HttpStatus.CONFLICT,
                "Ya existe la sección " + seccion.getNombreSeccion().trim() + " en el periodo " + seccion.getPeriodoAcademico());
    }

    private Seccion obtener(Integer id) {
        return seccionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sección no encontrada"));
    }
}
