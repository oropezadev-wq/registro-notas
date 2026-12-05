package pe.idat.notas.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Página de inicio de la API (pública): confirma que está encendida y dice dónde está la aplicación.
 * Así, quien abre http://localhost:9091 en el navegador no ve un 401 sin explicación.
 */
@RestController
public class InicioController {

    @Value("${app.cors.origen}")
    private String aplicacion;

    @GetMapping("/")
    public Map<String, String> inicio() {
        Map<String, String> datos = new LinkedHashMap<>();
        datos.put("api", "Registro de notas");
        datos.put("estado", "activa");
        datos.put("aplicacion", aplicacion);
        datos.put("login", "POST /api/auth/login con {dni, contrasena}");
        datos.put("seguridad", "Las rutas /api/... piden el token JWT: sin token responden 401 y con otro rol, 403.");
        return datos;
    }
}
