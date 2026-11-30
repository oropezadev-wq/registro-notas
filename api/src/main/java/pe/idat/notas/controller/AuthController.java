package pe.idat.notas.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.dto.LoginRequest;
import pe.idat.notas.dto.LoginResponse;
import pe.idat.notas.model.Usuario;
import pe.idat.notas.repository.UsuarioRepository;
import pe.idat.notas.security.JwtUtil;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthController(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    /** Valida DNI y contraseña y devuelve el token JWT. El mismo mensaje sirve para DNI o contraseña incorrectos. */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest datos) {
        Usuario usuario = usuarioRepository.findByDni(datos.dni())
                .filter(u -> passwordEncoder.matches(datos.contrasena(), u.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "DNI o contraseña incorrectos"));

        if (!Boolean.TRUE.equals(usuario.getEstado())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "El usuario está desactivado");
        }

        String rol = usuario.getRol().getNombreRol();
        String nombre = usuario.getNombre() + " " + usuario.getApellido();
        String token = jwtUtil.generarToken(usuario.getDni(), rol, nombre);
        long expiraEn = System.currentTimeMillis() + jwtUtil.getExpiracionMs();
        return new LoginResponse(token, usuario.getDni(), nombre, rol, expiraEn);
    }
}
