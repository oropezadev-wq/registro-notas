package pe.idat.notas.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pe.idat.notas.dto.UsuarioRequest;
import pe.idat.notas.dto.UsuarioResponse;
import pe.idat.notas.model.Alumno;
import pe.idat.notas.model.Docente;
import pe.idat.notas.model.Rol;
import pe.idat.notas.model.Usuario;
import pe.idat.notas.repository.AlumnoRepository;
import pe.idat.notas.repository.DocenteRepository;
import pe.idat.notas.repository.RolRepository;
import pe.idat.notas.repository.UsuarioRepository;

import java.util.List;

/**
 * Lógica del mantenimiento de usuarios.
 * Al crear un usuario DOCENTE o ALUMNO también se crea su fila en la tabla docente o alumno.
 * "Eliminar" un usuario lo desactiva (estado = 0) para no perder sus notas ni su historial.
 */
@Service
public class UsuarioService {

    public static final String ROL_ADMIN = "ADMIN";
    public static final String ROL_DOCENTE = "DOCENTE";
    public static final String ROL_ALUMNO = "ALUMNO";

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final DocenteRepository docenteRepository;
    private final AlumnoRepository alumnoRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarioRepository, RolRepository rolRepository,
                          DocenteRepository docenteRepository, AlumnoRepository alumnoRepository,
                          PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.docenteRepository = docenteRepository;
        this.alumnoRepository = alumnoRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UsuarioResponse> listar() {
        return usuarioRepository.findAll().stream().map(this::aRespuesta).toList();
    }

    public UsuarioResponse buscar(Integer id) {
        return aRespuesta(obtener(id));
    }

    @Transactional
    public UsuarioResponse crear(UsuarioRequest datos) {
        if (datos.password() == null || datos.password().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña es obligatoria");
        }
        if (usuarioRepository.existsByDni(datos.dni())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un usuario con ese DNI");
        }
        if (usuarioRepository.existsByEmail(datos.email().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un usuario con ese correo");
        }
        Rol rol = rolRepository.findById(datos.idRol())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "El rol no existe"));

        Usuario usuario = new Usuario();
        usuario.setDni(datos.dni());
        usuario.setRol(rol);
        copiarDatosBasicos(datos, usuario);
        usuario.setPasswordHash(passwordEncoder.encode(datos.password()));
        usuario = usuarioRepository.save(usuario);

        if (ROL_DOCENTE.equals(rol.getNombreRol())) {
            Docente docente = new Docente();
            docente.setUsuario(usuario);
            copiarDatosDocente(datos, docente);
            docenteRepository.save(docente);
        } else if (ROL_ALUMNO.equals(rol.getNombreRol())) {
            Alumno alumno = new Alumno();
            alumno.setUsuario(usuario);
            copiarDatosAlumno(datos, alumno);
            alumnoRepository.save(alumno);
        }
        return aRespuesta(usuario);
    }

    /** El DNI y el rol no se cambian al editar: identifican al usuario y a su perfil. */
    @Transactional
    public UsuarioResponse actualizar(Integer id, UsuarioRequest datos, String dniSesion) {
        Usuario usuario = obtener(id);
        String email = datos.email().trim();
        if (!usuario.getEmail().equalsIgnoreCase(email) && usuarioRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un usuario con ese correo");
        }
        if (usuario.getDni().equals(dniSesion) && Boolean.FALSE.equals(datos.estado())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No puede desactivar su propio usuario");
        }
        copiarDatosBasicos(datos, usuario);
        if (datos.password() != null && !datos.password().isBlank()) {
            usuario.setPasswordHash(passwordEncoder.encode(datos.password()));
        }
        usuarioRepository.save(usuario);

        docenteRepository.findByUsuarioIdUsuario(id).ifPresent(docente -> {
            copiarDatosDocente(datos, docente);
            docenteRepository.save(docente);
        });
        alumnoRepository.findByUsuarioIdUsuario(id).ifPresent(alumno -> {
            copiarDatosAlumno(datos, alumno);
            alumnoRepository.save(alumno);
        });
        return aRespuesta(usuario);
    }

    @Transactional
    public void desactivar(Integer id, String dniSesion) {
        Usuario usuario = obtener(id);
        if (usuario.getDni().equals(dniSesion)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No puede desactivar su propio usuario");
        }
        usuario.setEstado(false);
        usuarioRepository.save(usuario);
    }

    public boolean existeDni(String dni) {
        return usuarioRepository.existsByDni(dni);
    }

    public boolean existeEmail(String email) {
        return usuarioRepository.existsByEmail(email);
    }

    private Usuario obtener(Integer id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
    }

    private void copiarDatosBasicos(UsuarioRequest datos, Usuario usuario) {
        usuario.setNombre(datos.nombre().trim());
        usuario.setApellido(datos.apellido().trim());
        usuario.setEmail(datos.email().trim());
        usuario.setEstado(datos.estado() == null || datos.estado());
    }

    private void copiarDatosDocente(UsuarioRequest datos, Docente docente) {
        docente.setEspecialidad(textoONulo(datos.especialidad()));
        docente.setGradoAcademico(textoONulo(datos.gradoAcademico()));
        docente.setTelefono(textoONulo(datos.telefono()));
    }

    private void copiarDatosAlumno(UsuarioRequest datos, Alumno alumno) {
        alumno.setDniApoderado(textoONulo(datos.dniApoderado()));
        alumno.setTelefono(textoONulo(datos.telefono()));
        alumno.setFechaNacimiento(datos.fechaNacimiento());
    }

    private String textoONulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private UsuarioResponse aRespuesta(Usuario u) {
        Docente d = docenteRepository.findByUsuarioIdUsuario(u.getIdUsuario()).orElse(null);
        Alumno a = alumnoRepository.findByUsuarioIdUsuario(u.getIdUsuario()).orElse(null);
        String telefono = d != null ? d.getTelefono() : (a != null ? a.getTelefono() : null);
        return new UsuarioResponse(
                u.getIdUsuario(), u.getDni(), u.getNombre(), u.getApellido(), u.getEmail(),
                u.getEstado(), u.getFechaCreacion(),
                u.getRol().getIdRol(), u.getRol().getNombreRol(),
                d != null ? d.getIdDocente() : null,
                d != null ? d.getEspecialidad() : null,
                d != null ? d.getGradoAcademico() : null,
                a != null ? a.getIdAlumno() : null,
                a != null ? a.getDniApoderado() : null,
                a != null ? a.getFechaNacimiento() : null,
                telefono);
    }
}
