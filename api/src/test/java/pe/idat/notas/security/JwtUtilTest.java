package pe.idat.notas.security;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilTest {

    private JwtUtil jwtUtil;

    @BeforeEach
    void preparar() {
        jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", "clave-de-prueba-con-mas-de-32-caracteres-123456");
        ReflectionTestUtils.setField(jwtUtil, "expiracionMs", 60000L);
    }

    @Test
    void elTokenGuardaDniRolYNombre() {
        String token = jwtUtil.generarToken("12345678", "DOCENTE", "Ana Pérez");

        Claims datos = jwtUtil.leerToken(token);

        assertEquals("12345678", datos.getSubject());
        assertEquals("DOCENTE", datos.get("rol", String.class));
        assertEquals("Ana Pérez", datos.get("nombre", String.class));
    }

    @Test
    void unTokenAlteradoNoSeAcepta() {
        String token = jwtUtil.generarToken("12345678", "ALUMNO", "Luis Rojas");
        String alterado = token.substring(0, token.length() - 2) + "xx";

        assertThrows(Exception.class, () -> jwtUtil.leerToken(alterado));
    }

    @Test
    void unTokenVencidoNoSeAcepta() {
        ReflectionTestUtils.setField(jwtUtil, "expiracionMs", -1000L);
        String token = jwtUtil.generarToken("12345678", "ADMIN", "Admin");

        assertThrows(Exception.class, () -> jwtUtil.leerToken(token));
    }
}
