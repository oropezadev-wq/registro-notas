# Registro de Notas

Aplicación web para un colegio: el **administrador** gestiona usuarios, secciones, cursos, matrículas, asignaciones y notas de cualquier curso; el **docente** consulta sus cursos y alumnos y registra notas; el **alumno** consulta sus cursos y sus notas. El acceso se controla con login por DNI y contraseña y un token **JWT**.

Proyecto del curso Desarrollo de Interfaces 3 (IDAT).

> **Estado:** la API cubre las 9 tablas del diagrama y Angular tiene todas las pantallas de los tres roles: usuarios, secciones, cursos, matrículas, asignaciones, notas, roles y reportes de rendimiento (administrador), registro de notas con promedio (docente) y consulta de notas (alumno).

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

**Script de la base: [`database/bd_registro_notas.sql`](database/bd_registro_notas.sql)**. Crea la base `bd_registro_notas` con las 9 tablas y carga los datos de prueba; se puede ejecutar varias veces porque borra y vuelve a crear la base. Probado en MySQL 8.4 y en MariaDB 10.4 (la de XAMPP).

Se respetan las 9 tablas del diagrama del curso: `rol`, `usuario`, `docente`, `alumno`, `seccion`, `matricula`, `curso`, `nota_curso` y `asignacion_curso`, con sus mismas columnas y relaciones.

Cambios agregados (no se quitó nada):

- `usuario.dni`, `usuario.email` y `rol.nombre_rol` son únicos.
- `docente.id_usuario` y `alumno.id_usuario` son únicos: un usuario tiene como máximo un perfil de docente o de alumno.
- Columna nueva `nota_curso.numero_evaluacion` (1, 2 o 3), única por alumno y curso: indica en qué columna va cada nota, para que al borrar la Evaluación 1 las evaluaciones 2 y 3 no se corran de lugar. La columna `ponderacion` del diagrama se mantiene.

Datos de prueba que carga el script:

| Rol | DNI | Contraseña |
|---|---|---|
| Administrador | 10000001 | admin123 |
| Docentes | 20000001, 20000002, 20000003 | docente123 |
| Alumnos | 30000001 al 30000006 | alumno123 |

Además: 2 secciones (4to A y 4to B, 2026-II), 5 cursos, 6 matrículas, 5 asignaciones y 29 notas: cada alumno tiene sus 3 evaluaciones, menos Diego en Matemática (4to A), que tiene 2 para registrar la tercera en la demo. Valeria desaprueba Ciencia y Tecnología (8.90), para ver el caso en rojo en las pantallas y en el reporte.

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
docker exec -i mysql-notas mysql --default-character-set=utf8mb4 -uroot -padmin < database/bd_registro_notas.sql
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

Queda en `http://localhost:9091`: al abrir esa dirección en el navegador muestra que la API está activa y la dirección de la aplicación. Los datos (`/api/...`) piden el token, así que abrirlos directo en el navegador da 401; la aplicación se usa en `http://localhost:4200`. Usa el puerto 9091 para poder correr junto al ejemplo de clase, que usa el 9090. Si sale `Access denied for user 'root'`, la contraseña del paso anterior no es la de su MySQL.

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
| `/admin`, `/admin/usuarios`, `/admin/secciones`, `/admin/cursos`, `/admin/matriculas`, `/admin/asignaciones`, `/admin/notas`, `/admin/notas/:idCurso`, `/admin/roles`, `/admin/reportes` | `authGuard` + `roleGuard` con `roles: ['ADMIN']` | Lazy (`loadChildren` → `admin.routes.ts`; cada pantalla con `loadComponent`) |
| `/docente` y `/docente/curso/:idCurso` (notas del curso) | `authGuard` + `roleGuard` con `roles: ['DOCENTE']`; la API responde 403 si el curso no es del docente | Lazy (`docente.routes.ts`) |
| `/alumno` y `/alumno/notas` | `authGuard` + `roleGuard` con `roles: ['ALUMNO']` | Lazy (`alumno.routes.ts`) |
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
| `/cursos` | GET, GET `/{id}`, GET `/{id}/alumnos`, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN |
| `/matriculas` | GET, GET `/{id}`, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN |
| `/asignaciones` | GET, GET `/{id}`, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN |
| `/docentes`, `/alumnos` | GET, GET `/{id}`, PUT `/{id}` (se crean junto con su usuario) | ADMIN |
| `/notas?idCurso=` | GET, POST, PUT `/{id}`, DELETE `/{id}` | ADMIN o DOCENTE del curso |
| `/docente/cursos`, `/docente/cursos/{id}/alumnos` | GET | DOCENTE |
| `/alumno/cursos`, `/alumno/notas` | GET | ALUMNO |

Reglas principales:

- Al crear un usuario DOCENTE o ALUMNO se crea también su fila en `docente` o `alumno`, en la misma transacción.
- "Eliminar" un usuario lo **desactiva** (`estado = 0`): ya no puede iniciar sesión y su token deja de servir al instante (`JwtFilter` revisa que siga activo), pero se conservan sus notas y matrículas. El administrador no puede desactivarse a sí mismo.
- Roles: ADMIN, DOCENTE y ALUMNO no se renombran ni se eliminan (409), porque los permisos dependen de su nombre. En la pantalla de roles se edita su descripción y se ve cuántos usuarios activos tiene cada uno.
- El DNI y el rol no se cambian al editar. La contraseña se cambia solo si se escribe una nueva.
- Notas: máximo **3 por alumno en cada curso**, calificación de 0 a 20, ponderación de 1 a 100 % y la **suma de ponderaciones del alumno en el curso no pasa de 100 %**. Cada nota ocupa una evaluación (1, 2 o 3) que no se repite (409): si se borra la Evaluación 1, la 2 y la 3 siguen en su columna y la 1 queda «Pendiente» para volver a llenarla. El alumno debe estar matriculado en la sección del curso. El docente solo registra notas en los cursos que tiene asignados; el administrador, en cualquier curso, con la misma pantalla (`/admin/notas`).
- Secciones: el periodo se elige de una lista (año actual y siguiente) y la API exige el formato `2026-I`, `2026-II` o `2026-III`; el nombre se ordena solo ("3ro  a" queda "3ro A"); no se repite el mismo nombre en el mismo periodo (409) y la capacidad no puede bajar de los alumnos ya matriculados.
- Búsqueda por DNI: usuarios, matrículas y la tabla de notas buscan alumnos por DNI o nombre; asignaciones busca docentes por DNI o nombre.
- Las notas siempre muestran las 3 evaluaciones del curso: las que faltan aparecen como «Pendiente» (en la consulta del alumno y en la tabla del docente y del administrador).
- Matrículas: no se repite un alumno en la misma sección ni se pasa la capacidad máxima, tampoco al reactivar una matrícula retirada.
- El docente solo ve sus cursos activos: un curso desactivado deja de aparecer en su portal.
- Asignaciones: un docente no tiene dos veces el mismo curso activo, tampoco al reactivar una asignación.
- Si un registro está relacionado con otros (por ejemplo, un curso con notas), no se elimina y la API responde 409.

## Pipes, directivas y validadores propios

- **Servicio por entidad** con `HttpClient`: `UsuarioService`, `RolService`, `SeccionService`, `CursoService`, `MatriculaService`, `AsignacionService`, `NotaService`, `AlumnoService`, `DocenteService`, `AuthService` y `PortalService`. `SeccionService`, `CursoService`, `MatriculaService` y `AsignacionService` heredan de `CrudService<T, R>` (`core/services/crud.service.ts`), que arma listar, buscar, crear, actualizar y eliminar sobre `/api/{recurso}`. `UsuarioService` y `NotaService` tienen métodos propios porque sus operaciones son distintas (desactivar un usuario, listar notas por curso).
- **Pipes propios:** `rolTexto` (ADMIN → Administrador), `estadoTexto` (Activo/Inactivo), `filtroUsuarios` (búsqueda por texto y rol), `promedio` (promedio ponderado de una lista de notas) y `condicionNota` (Aprobado, Desaprobado o Sin notas).
- **Directivas propias:** `appSoloNumeros` (solo dígitos en DNI y teléfono) y `appColorNota` (pinta la nota en azul si aprueba y en rojo si desaprueba).
- **Validadores propios:** texto sin solo espacios, fecha de nacimiento pasada, periodo académico (`2026-I`, `2026-II`), máximo 2 decimales, peso disponible de la nota y validadores asíncronos que consultan a la API si el DNI o el correo ya existen.
- **Componente compartido** `app-mensajes` para las alertas de éxito y error de cada pantalla.
- Formularios reactivos con mensajes por campo; los campos de docente o de alumno aparecen según el rol elegido.

### Promedio de notas

Cada nota tiene un peso (ponderación) en %. El promedio es ponderado y considera las 3 evaluaciones: la que aún no tiene nota cuenta 0.

```
promedio = (nota1 × peso1 + nota2 × peso2 + nota3 × peso3) / 100
```

Ejemplo: 15 (30 %), 17 (30 %) y 18 (40 %) → (450 + 510 + 720) / 100 = **16.80**. Con notas pendientes se divide igual entre 100: 15 (30 %) y 17 (30 %) sin la tercera dan 9.60, y suben a 16.80 cuando se registra el 18. Se aprueba con **10.5 o más** (11 al redondear en la escala vigesimal). El cálculo está en `core/utils/promedio.ts`. Al registrar una nota, la pantalla propone la primera evaluación libre (por ejemplo, `Ev. 3`), su nombre (`Evaluación 3`) y el peso que queda.

## Pruebas

| Prueba | Cómo correrla | Resultado |
|---|---|---|
| Unitarias de la API (JWT, máximo 3 notas, suma de pesos hasta 100 %, evaluación que no se repite) | `cd api && ./mvnw test` | 9 de 9 correctas |
| Unitarias de Angular (guards, pipes, directiva, validadores, servicios REST, promedio, reporte, lectura del JWT) | `cd frontend && npx ng test --watch=false` | 53 de 53 correctas |
| Funcionales de la API con curl | API encendida y base recién cargada: `bash pruebas/pruebas-api.sh` | 72 de 72 correctas |
| Navegador (Edge): login, guards, usuarios y roles | API y frontend encendidos y base recién cargada: `cd pruebas/navegador && npm install && npm run prueba` | 31 de 31 correctas |
| Navegador (Edge): secciones, cursos, matrículas, asignaciones, notas del administrador y del docente, y consulta del alumno | Base recién cargada otra vez: `npm run prueba:academica` | 55 de 55 correctas |
| Navegador (Edge): reportes del administrador (compara cada curso con un cálculo independiente hecho con los datos de la API) | Base recién cargada otra vez: `npm run prueba:reportes` | 24 de 24 correctas |

Las pruebas funcionales cubren: login correcto e incorrecto, acceso sin token (401) y con rol sin permiso (403), CRUD de usuarios con DNI y correo repetidos, desactivación (el token deja de servir al instante), roles protegidos y edición de su descripción, secciones con formato de periodo, cursos con filtro por sección, matrículas con capacidad máxima, retiro y reactivación, asignaciones repetidas, notas con el máximo de 3, la suma de pesos hasta 100 % y cursos ajenos, promedio ponderado recalculado al registrar, editar y eliminar, consulta de notas del alumno, reportes por curso y sección con filtro por periodo e impresión, redirecciones de los guards, página 404, vencimiento del token y vista en celular.

Las pruebas de navegador modifican datos: antes de cada una se vuelve a cargar `database/bd_registro_notas.sql`. También guardan capturas en `docs/capturas` y reemplazan las del repositorio; para guardarlas en otra carpeta se pasa la ruta al final, por ejemplo `npm run prueba -- C:/temp/capturas`.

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

| Secciones con matriculados / capacidad | Matrículas |
|---|---|
| ![Secciones](docs/capturas/13-secciones.png) | ![Matrículas](docs/capturas/15-matriculas.png) |

| Docente: registro de notas con promedio | Alumno: consulta de notas |
|---|---|
| ![Notas del docente](docs/capturas/17-notas-docente.png) | ![Mis notas](docs/capturas/18-mis-notas.png) |

**Reportes del administrador**

![Reportes](docs/capturas/20-reportes.png)

**Roles**

![Roles](docs/capturas/21-roles.png)

**Administrador: notas de cualquier curso**

![Notas del administrador](docs/capturas/22-notas-administrador.png)

Todas las capturas están en [docs/capturas](docs/capturas).

## Integrantes

- Oropeza Ávila, Wali Jhonatan
- Lopez Marmanillo, Abraham Sebastiam
- Espinoza Quito, Rosmery
