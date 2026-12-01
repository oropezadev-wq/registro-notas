# Registro de Notas

Aplicación web para un colegio: el **administrador** gestiona usuarios, secciones, cursos, matrículas y asignaciones; el **docente** consulta sus cursos y alumnos y registra notas; el **alumno** consulta sus cursos y sus notas. El acceso se controla con login por DNI y contraseña y un token **JWT**.

Proyecto del curso Desarrollo de Interfaces 3 (IDAT).

> **Estado: avance.** La API está completa (las 9 tablas del diagrama). En Angular están listos el login, los guards, los interceptores y el mantenimiento de usuarios del administrador. Faltan las pantallas de cursos, notas y consulta de notas (ver [Pendiente](#pendiente)).

## Arquitectura

```mermaid
flowchart LR
    A["Angular 21<br/>(SPA, puerto 4200)"] -- "HTTP + Authorization: Bearer JWT" --> B["API Spring Boot 4<br/>(puerto 9091)"]
    B -- "JPA / Hibernate" --> C[("MySQL 8<br/>bd_registro_notas")]
```

| Parte | Tecnología |
|---|---|
| Frontend | Angular 21 (componentes standalone, signals, formularios reactivos), Bootstrap 5.3 y Bootstrap Icons |
| API | Java 17+, Spring Boot 4.0, Spring Security, Spring Data JPA, Bean Validation, JJWT 0.11 |
| Base de datos | MySQL 8 (probado con 8.4 en Docker) |
| Pruebas | JUnit 5 + Mockito (API), Vitest (Angular), curl y Playwright con Microsoft Edge (funcionales) |

```
registro-notas/
├── api/          API REST (Spring Boot)
├── frontend/     Aplicación Angular
├── database/     Script que crea la base y carga datos de prueba
├── pruebas/      Pruebas funcionales (API con curl y navegador)
└── docs/capturas Capturas de las pruebas
```

## Base de datos

Se respetan las 9 tablas del diagrama del curso: `rol`, `usuario`, `docente`, `alumno`, `seccion`, `matricula`, `curso`, `nota_curso` y `asignacion_curso`, con sus mismas columnas y relaciones.

Cambios agregados (no se quitó nada):

- `usuario.dni`, `usuario.email` y `rol.nombre_rol` son únicos.
- `docente.id_usuario` y `alumno.id_usuario` son únicos: un usuario tiene como máximo un perfil de docente o de alumno.

Datos de prueba que carga el script:

| Rol | DNI | Contraseña |
|---|---|---|
| Administrador | 10000001 | admin123 |
| Docentes | 20000001, 20000002, 20000003 | docente123 |
| Alumnos | 30000001 al 30000006 | alumno123 |

Además: 2 secciones (4to A y 4to B, 2026-II), 5 cursos, 6 matrículas, 5 asignaciones y 11 notas.

## Instalación y ejecución

Requisitos: Java 17 o superior, Node.js 20.19 o superior y MySQL 8 (MySQL Workbench o XAMPP). No hace falta instalar Maven: la API trae `mvnw`.

### 1. Base de datos (MySQL Workbench)

1. Abrir MySQL Workbench y conectarse al servidor local.
2. **File → Open SQL Script** y elegir `database/bd_registro_notas.sql`.
3. Ejecutar todo el script con el rayo (⚡).

Se crea la base `bd_registro_notas` con las 9 tablas y los datos de prueba. El script borra y vuelve a crear la base, así que sirve también para reiniciar los datos.

Con XAMPP: encender MySQL, entrar a phpMyAdmin, pestaña **Importar** y elegir el mismo archivo.

<details>
<summary>Opcional: con Docker</summary>

```bash
docker run -d --name mysql-notas -p 3306:3306 -e MYSQL_ROOT_PASSWORD=admin mysql:8.4
docker exec -i mysql-notas mysql -uroot -padmin < database/bd_registro_notas.sql
```
</details>

### 2. API

**Antes de correrla**, poner el usuario y la contraseña de **su** MySQL en `api/src/main/resources/application.properties`:

```properties
spring.datasource.username=root
spring.datasource.password=admin
```

Cambiar `admin` por la contraseña de su MySQL (en XAMPP suele ir vacía: `spring.datasource.password=`).

Correrla desde IntelliJ (abrir la carpeta `api` y ejecutar `RegistroNotasApiApplication`) o por consola:

```bash
cd api
mvnw.cmd spring-boot:run      # Windows
./mvnw spring-boot:run        # Linux o Mac
```

Queda en `http://localhost:9091`. Usa el puerto 9091 para poder correr junto al ejemplo de clase, que usa el 9090. Si sale `Access denied for user 'root'`, la contraseña del paso anterior no es la de su MySQL.

### 3. Frontend

```bash
cd frontend
npm install
npm start
```

Abrir `http://localhost:4200` e ingresar con un usuario de la tabla de arriba. La dirección de la API está en `frontend/src/environments/environment.ts`.

## Rutas y guards (Angular)

| Ruta | Acceso | Carga |
|---|---|---|
| `/login` | Pública. `loginGuard`: si ya hay sesión, lleva al inicio del rol | Lazy (`loadComponent`) |
| `/admin` y `/admin/usuarios` | `authGuard` + `roleGuard` con `roles: ['ADMIN']` | Lazy (`loadChildren` → `admin.routes.ts`) |
| `/docente` | `authGuard` + `roleGuard` con `roles: ['DOCENTE']` | Lazy (`docente.routes.ts`) |
| `/alumno` | `authGuard` + `roleGuard` con `roles: ['ALUMNO']` | Lazy (`alumno.routes.ts`) |
| `/acceso-denegado` | Con sesión; aquí envía el `roleGuard` cuando el rol no corresponde | Lazy |
| `**` | Cualquier dirección que no existe: página 404 | Lazy |

Las rutas protegidas son hijas del componente `Panel` (barra de navegación con el menú del rol), así el `authGuard` se aplica una sola vez con `canActivate` y `canActivateChild`.

- **authGuard** (`core/guards/auth.guard.ts`): deja pasar solo con un token vigente. Si el token venció, cierra la sesión y avisa en el login.
- **roleGuard** (`core/guards/role.guard.ts`): compara el rol de la sesión con `data.roles` de la ruta.
- **loginGuard** (`core/guards/login.guard.ts`): evita volver al login con la sesión abierta.

## Autenticación con JWT

1. El login envía `POST /api/auth/login` con `{ dni, contrasena }`. La API compara la contraseña con BCrypt y responde `{ token, dni, nombre, rol, expiraEn }`.
2. El token lleva el DNI, el rol y la fecha de vencimiento (`exp`, 2 horas). `AuthService` guarda la sesión en `sessionStorage` (se borra al cerrar la pestaña) y lee `exp` del propio token.
3. **authInterceptor** agrega `Authorization: Bearer <token>` a cada petición. Si el token ya venció, no envía la petición y cierra la sesión.
4. **errorInterceptor** usa `catchError`: con 401 cierra la sesión, con 403 muestra "no tiene permiso", con 0 avisa que la API no responde y en los demás casos muestra el `message` de la API.
5. **Control de expiración:** al iniciar sesión se programa el cierre automático para el momento en que vence el token; el login muestra "Su sesión expiró".

En la API, `JwtFilter` valida el token en cada petición y `SecurityConfig` define el acceso por rol. Sin token o con token vencido responde **401**; con un rol sin permiso responde **403**.

## Servicios REST de la API

Todas las rutas empiezan con `/api`. Los errores vuelven como `{ "message": "..." }`.

| Recurso | Métodos | Rol |
|---|---|---|
| `/auth/login` | POST | Público |
| `/usuarios` | GET, GET `/{id}`, POST, PUT `/{id}`, DELETE `/{id}` (desactiva) | ADMIN |
| `/usuarios/existe-dni/{dni}`, `/usuarios/existe-email/{email}` | GET | ADMIN |
| `/roles` | GET, GET `/{id}`, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN |
| `/secciones` | GET, GET `/{id}`, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN |
| `/cursos` | GET, GET `/{id}`, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN |
| `/matriculas` | GET, GET `/{id}`, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN |
| `/asignaciones` | GET, GET `/{id}`, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN |
| `/docentes`, `/alumnos` | GET, GET `/{id}`, PUT `/{id}` (se crean junto con su usuario) | ADMIN |
| `/notas?idCurso=` | GET, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN o DOCENTE del curso |
| `/docente/cursos`, `/docente/cursos/{id}/alumnos` | GET | DOCENTE |
| `/alumno/cursos`, `/alumno/notas` | GET | ALUMNO |

Reglas principales:

- Al crear un usuario DOCENTE o ALUMNO se crea también su fila en `docente` o `alumno`, en la misma transacción.
- "Eliminar" un usuario lo **desactiva** (`estado = 0`): ya no puede iniciar sesión, pero se conservan sus notas y matrículas. El administrador no puede desactivarse a sí mismo.
- El DNI y el rol no se cambian al editar. La contraseña se cambia solo si se escribe una nueva.
- Notas: máximo **3 por alumno en cada curso**, calificación de 0 a 20, ponderación de 1 a 100 %. El alumno debe estar matriculado en la sección del curso y el docente solo registra notas en los cursos que tiene asignados.
- Matrículas: no se repite un alumno en la misma sección ni se pasa la capacidad máxima.
- Si un registro está relacionado con otros (por ejemplo, un curso con notas), no se elimina y la API responde 409.

## Pipes, directivas y validadores propios

- **Servicio por entidad** (`UsuarioService`, `RolService`, `AuthService`, `PortalService`) con `HttpClient`.
- **Pipes propios:** `rolTexto` (ADMIN → Administrador), `estadoTexto` (Activo/Inactivo) y `filtroUsuarios` (búsqueda por texto y rol en la tabla).
- **Directiva propia:** `appSoloNumeros`, que deja escribir solo dígitos en DNI y teléfono.
- **Validadores propios:** texto sin solo espacios, fecha de nacimiento pasada y validadores asíncronos que consultan a la API si el DNI o el correo ya existen.
- Formularios reactivos con mensajes por campo; los campos de docente o de alumno aparecen según el rol elegido.

## Pruebas

| Prueba | Cómo correrla | Resultado |
|---|---|---|
| Unitarias de la API (JWT y regla de máximo 3 notas) | `cd api && ./mvnw test` | 6 de 6 correctas |
| Unitarias de Angular (guards, pipes, validadores, lectura del JWT) | `cd frontend && npx ng test --watch=false` | 16 de 16 correctas |
| Funcionales de la API con curl | API encendida y base recién cargada: `bash pruebas/pruebas-api.sh` | 50 de 50 correctas |
| Funcionales en el navegador (Edge) | API y frontend encendidos y base recién cargada: `cd pruebas/navegador && npm install && npm run prueba` | 28 de 28 correctas |

Las pruebas funcionales cubren: login correcto e incorrecto, acceso sin token (401) y con rol sin permiso (403), CRUD de usuarios con DNI y correo repetidos, desactivación, secciones, cursos, matrículas con capacidad máxima, asignaciones, notas con el máximo de 3 y cursos ajenos, consultas del docente y del alumno, redirecciones de los guards, página 404, vencimiento del token y vista en celular.

### Capturas

| Login | Usuarios: registro de un docente |
|---|---|
| ![Login](docs/capturas/01-login.png) | ![Registro de usuario](docs/capturas/04-usuarios-registro-docente.png) |

| Inicio del administrador | Usuario desactivado |
|---|---|
| ![Inicio del administrador](docs/capturas/02-inicio-admin.png) | ![Usuario desactivado](docs/capturas/06-usuarios-desactivado.png) |

| Acceso denegado (roleGuard) | Sesión expirada |
|---|---|
| ![Acceso denegado](docs/capturas/08-acceso-denegado.png) | ![Sesión expirada](docs/capturas/11-sesion-expirada.png) |

Todas las capturas están en [docs/capturas](docs/capturas).

## Pendiente

- Administrador: pantallas de secciones, cursos, matrículas y asignaciones (la API ya las tiene).
- Docente: consultar alumnos de cada curso y registrar notas (máximo 3, con promedio).
- Alumno: consultar sus notas y promedio por curso.

## Integrantes

- Oropeza Ávila, Wali Jhonatan
- Lopez Marmanillo, Abraham Sebastiam
- Espinoza, Rosmery
