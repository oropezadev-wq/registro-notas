package pe.idat.notas.dto;

/** Respuesta del login: el token JWT y los datos que el frontend muestra. */
public record LoginResponse(String token, String dni, String nombre, String rol, long expiraEn) {
}
