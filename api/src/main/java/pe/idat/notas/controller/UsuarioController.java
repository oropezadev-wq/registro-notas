package pe.idat.notas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pe.idat.notas.dto.UsuarioRequest;
import pe.idat.notas.dto.UsuarioResponse;
import pe.idat.notas.service.UsuarioService;

import java.util.List;

/** Mantenimiento de usuarios (solo ADMIN). */
@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    public List<UsuarioResponse> listar() {
        return usuarioService.listar();
    }

    @GetMapping("/{id}")
    public UsuarioResponse buscar(@PathVariable Integer id) {
        return usuarioService.buscar(id);
    }

    @PostMapping
    public ResponseEntity<UsuarioResponse> crear(@Valid @RequestBody UsuarioRequest datos) {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.crear(datos));
    }

    @PutMapping("/{id}")
    public UsuarioResponse actualizar(@PathVariable Integer id, @Valid @RequestBody UsuarioRequest datos,
                                      Authentication sesion) {
        return usuarioService.actualizar(id, datos, sesion.getName());
    }

    /** No borra la fila: desactiva al usuario para conservar sus notas y matrículas. */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> desactivar(@PathVariable Integer id, Authentication sesion) {
        usuarioService.desactivar(id, sesion.getName());
        return ResponseEntity.noContent().build();
    }

    /** Usados por los validadores asíncronos del formulario de Angular. */
    @GetMapping("/existe-dni/{dni}")
    public boolean existeDni(@PathVariable String dni) {
        return usuarioService.existeDni(dni);
    }

    @GetMapping("/existe-email/{email}")
    public boolean existeEmail(@PathVariable String email) {
        return usuarioService.existeEmail(email);
    }
}
