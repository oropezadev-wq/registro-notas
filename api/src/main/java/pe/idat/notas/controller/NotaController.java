package pe.idat.notas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pe.idat.notas.dto.NotaRequest;
import pe.idat.notas.model.NotaCurso;
import pe.idat.notas.service.NotaService;

import java.util.List;

/** Notas de un curso (ADMIN o DOCENTE del curso). Las reglas están en NotaService. */
@RestController
@RequestMapping("/api/notas")
public class NotaController {

    private final NotaService notaService;

    public NotaController(NotaService notaService) {
        this.notaService = notaService;
    }

    @GetMapping
    public List<NotaCurso> listarPorCurso(@RequestParam Integer idCurso, Authentication sesion) {
        return notaService.listarPorCurso(idCurso, sesion);
    }

    @PostMapping
    public ResponseEntity<NotaCurso> registrar(@Valid @RequestBody NotaRequest datos, Authentication sesion) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notaService.registrar(datos, sesion));
    }

    @PutMapping("/{id}")
    public NotaCurso actualizar(@PathVariable Integer id, @Valid @RequestBody NotaRequest datos, Authentication sesion) {
        return notaService.actualizar(id, datos, sesion);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id, Authentication sesion) {
        notaService.eliminar(id, sesion);
        return ResponseEntity.noContent().build();
    }
}
