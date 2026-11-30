package pe.idat.notas.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;

/** Crea y lee los tokens JWT. El token guarda el DNI (subject), el rol y el nombre. */
@Component
public class JwtUtil {

    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.expiracion-ms}")
    private long expiracionMs;

    private Key getClave() {
        return Keys.hmacShaKeyFor(secret.getBytes());
    }

    public String generarToken(String dni, String rol, String nombre) {
        Date ahora = new Date();
        return Jwts.builder()
                .setSubject(dni)
                .claim("rol", rol)
                .claim("nombre", nombre)
                .setIssuedAt(ahora)
                .setExpiration(new Date(ahora.getTime() + expiracionMs))
                .signWith(getClave(), SignatureAlgorithm.HS256)
                .compact();
    }

    /** Devuelve los datos del token o lanza una excepción si es inválido o ya venció. */
    public Claims leerToken(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getClave())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    public long getExpiracionMs() {
        return expiracionMs;
    }
}
