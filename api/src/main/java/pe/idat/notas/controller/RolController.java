package pe.idat.notas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.model.Rol;
import pe.idat.notas.repository.RolRepository;

import java.util.List;

@RestController
@RequestMapping("/api/roles")
public class RolController {

    private final RolRepository rolRepository;

    public RolController(RolRepository rolRepository) {
        this.rolRepository = rolRepository;
    }

    @GetMapping
    public List<Rol> listar() {
        return rolRepository.findAll();
    }

    @GetMapping("/{id}")
    public Rol buscar(@PathVariable Integer id) {
        return obtener(id);
    }

    @PostMapping
    public ResponseEntity<Rol> crear(@Valid @RequestBody Rol rol) {
        rol.setIdRol(null);
        return ResponseEntity.status(HttpStatus.CREATED).body(rolRepository.save(rol));
    }

    @PutMapping("/{id}")
    public Rol actualizar(@PathVariable Integer id, @Valid @RequestBody Rol datos) {
        Rol rol = obtener(id);
        rol.setNombreRol(datos.getNombreRol());
        rol.setDescripcion(datos.getDescripcion());
        return rolRepository.save(rol);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        rolRepository.delete(obtener(id));
        rolRepository.flush();
        return ResponseEntity.noContent().build();
    }

    private Rol obtener(Integer id) {
        return rolRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rol no encontrado"));
    }
}
