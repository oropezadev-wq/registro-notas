#!/usr/bin/env bash
# Pruebas funcionales de la API con curl.
# Requisitos: la API corriendo en http://localhost:9091 y la base recién cargada
# con database/bd_registro_notas.sql (las pruebas crean y modifican datos).
# Uso: bash pruebas/pruebas-api.sh

API="${API:-http://localhost:9091/api}"
OK=0
FALLAS=0

# probar "descripción" código_esperado método ruta [token] [json]
probar() {
  local desc="$1" esperado="$2" metodo="$3" ruta="$4" token="$5" datos="$6"
  local args=(-s -o /tmp/respuesta.json -w "%{http_code}" -X "$metodo" "$API$ruta")
  [ -n "$token" ] && args+=(-H "Authorization: Bearer $token")
  # El JSON va por la entrada estándar para que las tildes lleguen en UTF-8 (en Windows,
  # los argumentos de curl se convierten a otra codificación).
  [ -n "$datos" ] && args+=(-H "Content-Type: application/json" --data-binary @-)
  local codigo
  codigo=$(printf '%s' "$datos" | curl "${args[@]}")
  if [ "$codigo" = "$esperado" ]; then
    OK=$((OK + 1)); echo "OK     [$codigo] $desc"
  else
    FALLAS=$((FALLAS + 1)); echo "FALLA  [$codigo, se esperaba $esperado] $desc"; cat /tmp/respuesta.json; echo
  fi
}

token_de() {
  curl -s -X POST "$API/auth/login" -H "Content-Type: application/json" \
    -d "{\"dni\":\"$1\",\"contrasena\":\"$2\"}" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p'
}

echo "== Login"
probar "Login con contraseña incorrecta" 401 POST /auth/login "" '{"dni":"10000001","contrasena":"otra123"}'
probar "Login con DNI que no existe" 401 POST /auth/login "" '{"dni":"99999999","contrasena":"admin123"}'
probar "Login sin datos" 400 POST /auth/login "" '{"dni":"","contrasena":""}'
probar "Login correcto del administrador" 200 POST /auth/login "" '{"dni":"10000001","contrasena":"admin123"}'
grep -q '"rol":"ADMIN"' /tmp/respuesta.json && echo "OK     la respuesta trae el rol ADMIN" || { FALLAS=$((FALLAS + 1)); echo "FALLA  la respuesta no trae el rol"; }

ADMIN=$(token_de 10000001 admin123)
DOCENTE=$(token_de 20000001 docente123)
ALUMNO=$(token_de 30000001 alumno123)

echo "== Protección de rutas"
probar "Usuarios sin token" 401 GET /usuarios
probar "Usuarios con token alterado" 401 GET /usuarios "${ADMIN}x"
probar "Usuarios con token de alumno (rol sin permiso)" 403 GET /usuarios "$ALUMNO"
probar "Usuarios con token de docente (rol sin permiso)" 403 GET /usuarios "$DOCENTE"
probar "Portal docente con token de alumno" 403 GET /docente/cursos "$ALUMNO"
probar "Portal alumno con token de docente" 403 GET /alumno/cursos "$DOCENTE"

echo "== Usuarios (ADMIN)"
probar "Listar usuarios" 200 GET /usuarios "$ADMIN"
grep -q 'password' /tmp/respuesta.json && { FALLAS=$((FALLAS + 1)); echo "FALLA  la lista muestra la contraseña"; } || echo "OK     la lista no muestra contraseñas"
probar "Crear docente" 201 POST /usuarios "$ADMIN" '{"dni":"20000009","nombre":"Rosa","apellido":"León Prado","email":"rleon@colegio.edu.pe","password":"docente123","idRol":2,"especialidad":"Historia","gradoAcademico":"Licenciada","telefono":"987000111"}'
ID_NUEVO=$(sed -n 's/.*"idUsuario":\([0-9]*\).*/\1/p' /tmp/respuesta.json)
grep -q '"idDocente":[0-9]' /tmp/respuesta.json && echo "OK     se creó también la fila en docente" || { FALLAS=$((FALLAS + 1)); echo "FALLA  no se creó la fila en docente"; }
probar "Crear con DNI repetido" 409 POST /usuarios "$ADMIN" '{"dni":"20000009","nombre":"Otro","apellido":"Otro","email":"otro@colegio.edu.pe","password":"clave123","idRol":3}'
probar "Crear con correo repetido" 409 POST /usuarios "$ADMIN" '{"dni":"20000010","nombre":"Otro","apellido":"Otro","email":"rleon@colegio.edu.pe","password":"clave123","idRol":3}'
probar "Crear con DNI de 7 dígitos" 400 POST /usuarios "$ADMIN" '{"dni":"1234567","nombre":"Otro","apellido":"Otro","email":"x@colegio.edu.pe","password":"clave123","idRol":3}'
probar "Crear sin contraseña" 400 POST /usuarios "$ADMIN" '{"dni":"20000011","nombre":"Otro","apellido":"Otro","email":"y@colegio.edu.pe","idRol":3}'
probar "Editar el docente nuevo (sin cambiar contraseña)" 200 PUT "/usuarios/$ID_NUEVO" "$ADMIN" '{"dni":"20000009","nombre":"Rosa María","apellido":"León Prado","email":"rleon@colegio.edu.pe","idRol":2,"especialidad":"Historia del Perú","telefono":"987000111"}'
probar "El docente nuevo inicia sesión con su contraseña original" 200 POST /auth/login "" '{"dni":"20000009","contrasena":"docente123"}'
DOCENTE_NUEVO=$(token_de 20000009 docente123)
probar "El docente nuevo entra a su portal con su token" 200 GET /docente/cursos "$DOCENTE_NUEVO"
probar "Consultar si existe un DNI" 200 GET /usuarios/existe-dni/20000009 "$ADMIN"
grep -q true /tmp/respuesta.json && echo "OK     existe-dni responde true" || { FALLAS=$((FALLAS + 1)); echo "FALLA  existe-dni"; }
probar "Desactivar (eliminar) el docente nuevo" 204 DELETE "/usuarios/$ID_NUEVO" "$ADMIN"
probar "Un usuario desactivado no puede iniciar sesión" 401 POST /auth/login "" '{"dni":"20000009","contrasena":"docente123"}'
probar "El token de un usuario desactivado deja de servir al instante" 401 GET /docente/cursos "$DOCENTE_NUEVO"
probar "El administrador no puede desactivarse a sí mismo" 400 DELETE /usuarios/1 "$ADMIN"
probar "Listar roles" 200 GET /roles "$ADMIN"
probar "Editar la descripción del rol ALUMNO" 200 PUT /roles/3 "$ADMIN" '{"nombreRol":"ALUMNO","descripcion":"Estudiante matriculado en una sección"}'
probar "Renombrar el rol ADMIN (los permisos dependen del nombre)" 409 PUT /roles/1 "$ADMIN" '{"nombreRol":"JEFE","descripcion":"Otro nombre"}'
probar "Eliminar el rol DOCENTE" 409 DELETE /roles/2 "$ADMIN"

echo "== Secciones, cursos, matrículas y asignaciones (ADMIN)"
probar "Crear sección" 201 POST /secciones "$ADMIN" '{"nombreSeccion":"5to A","periodoAcademico":"2026-II","capacidadMaxima":1}'
ID_SEC=$(sed -n 's/.*"idSeccion":\([0-9]*\).*/\1/p' /tmp/respuesta.json)
probar "Crear sección repetida (mismo nombre y periodo)" 409 POST /secciones "$ADMIN" '{"nombreSeccion":"4to a","periodoAcademico":"2026-II","capacidadMaxima":30}'
probar "Crear sección con capacidad 0" 400 POST /secciones "$ADMIN" '{"nombreSeccion":"5to B","periodoAcademico":"2026-II","capacidadMaxima":0}'
probar "Crear curso en la sección nueva" 201 POST /cursos "$ADMIN" "{\"nombre\":\"Historia\",\"descripcion\":\"Historia del Perú\",\"seccion\":{\"idSeccion\":$ID_SEC}}"
ID_CUR=$(sed -n 's/.*"idCurso":\([0-9]*\).*/\1/p' /tmp/respuesta.json | head -1)
probar "Crear curso sin sección" 400 POST /cursos "$ADMIN" '{"nombre":"Arte"}'
probar "Editar curso" 200 PUT "/cursos/$ID_CUR" "$ADMIN" "{\"nombre\":\"Historia del Perú\",\"seccion\":{\"idSeccion\":$ID_SEC},\"estado\":true}"
probar "Matricular alumno 1 en la sección nueva" 201 POST /matriculas "$ADMIN" "{\"alumno\":{\"idAlumno\":1},\"seccion\":{\"idSeccion\":$ID_SEC}}"
ID_MAT=$(sed -n 's/.*"idMatricula":\([0-9]*\).*/\1/p' /tmp/respuesta.json)
probar "Matricular otra vez al mismo alumno" 409 POST /matriculas "$ADMIN" "{\"alumno\":{\"idAlumno\":1},\"seccion\":{\"idSeccion\":$ID_SEC}}"
probar "Matricular pasando la capacidad máxima" 409 POST /matriculas "$ADMIN" "{\"alumno\":{\"idAlumno\":2},\"seccion\":{\"idSeccion\":$ID_SEC}}"
probar "Retirar la matrícula del alumno 1" 200 PUT "/matriculas/$ID_MAT" "$ADMIN" '{"estado":false}'
probar "Matricular al alumno 2 en el cupo liberado" 201 POST /matriculas "$ADMIN" "{\"alumno\":{\"idAlumno\":2},\"seccion\":{\"idSeccion\":$ID_SEC}}"
probar "Reactivar la matrícula retirada con la sección llena" 409 PUT "/matriculas/$ID_MAT" "$ADMIN" '{"estado":true}'
probar "Asignar el curso nuevo a la docente 1" 201 POST /asignaciones "$ADMIN" "{\"docente\":{\"idDocente\":1},\"curso\":{\"idCurso\":$ID_CUR}}"
ID_ASIG=$(sed -n 's/.*"idAsignacion":\([0-9]*\).*/\1/p' /tmp/respuesta.json)
probar "Desactivar la asignación" 200 PUT "/asignaciones/$ID_ASIG" "$ADMIN" "{\"docente\":{\"idDocente\":1},\"curso\":{\"idCurso\":$ID_CUR},\"estado\":false}"
probar "Asignar de nuevo el mismo curso a la docente 1" 201 POST /asignaciones "$ADMIN" "{\"docente\":{\"idDocente\":1},\"curso\":{\"idCurso\":$ID_CUR}}"
probar "Reactivar la asignación vieja (quedaría repetida)" 409 PUT "/asignaciones/$ID_ASIG" "$ADMIN" "{\"docente\":{\"idDocente\":1},\"curso\":{\"idCurso\":$ID_CUR},\"estado\":true}"
probar "Eliminar un curso con notas (relacionado)" 409 DELETE /cursos/1 "$ADMIN"
probar "Listar docentes" 200 GET /docentes "$ADMIN"
probar "Listar alumnos" 200 GET /alumnos "$ADMIN"
probar "Listar matrículas" 200 GET /matriculas "$ADMIN"
probar "Listar asignaciones" 200 GET /asignaciones "$ADMIN"

echo "== Docente"
probar "Mis cursos asignados" 200 GET /docente/cursos "$DOCENTE"
probar "Alumnos de un curso propio" 200 GET /docente/cursos/1/alumnos "$DOCENTE"
probar "Alumnos de un curso ajeno" 403 GET /docente/cursos/2/alumnos "$DOCENTE"
probar "Notas de un curso propio" 200 GET "/notas?idCurso=1" "$DOCENTE"
probar "Registrar nota con peso 50 % (al alumno 1 le quedan 40 %)" 409 POST /notas "$DOCENTE" '{"idCurso":1,"idAlumno":1,"nombreEvaluacion":"Evaluación 3","calificacion":18,"ponderacion":50,"numeroEvaluacion":3}'
probar "Registrar 3.a nota del alumno 1 en Matemática" 201 POST /notas "$DOCENTE" '{"idCurso":1,"idAlumno":1,"nombreEvaluacion":"Evaluación 3","calificacion":18,"ponderacion":40,"numeroEvaluacion":3}'
ID_NOTA=$(sed -n 's/.*"idNota":\([0-9]*\).*/\1/p' /tmp/respuesta.json)
probar "Registrar 4.a nota (máximo 3)" 409 POST /notas "$DOCENTE" '{"idCurso":1,"idAlumno":1,"nombreEvaluacion":"Evaluación 4","calificacion":18,"ponderacion":10,"numeroEvaluacion":3}'
probar "Registrar calificación mayor a 20" 400 POST /notas "$DOCENTE" '{"idCurso":1,"idAlumno":3,"nombreEvaluacion":"Evaluación 2","calificacion":21,"ponderacion":30,"numeroEvaluacion":2}'
probar "Registrar nota de alumno no matriculado en la sección" 400 POST /notas "$DOCENTE" '{"idCurso":1,"idAlumno":4,"nombreEvaluacion":"Evaluación 1","calificacion":15,"ponderacion":30,"numeroEvaluacion":1}'
probar "Registrar nota en un curso ajeno" 403 POST /notas "$DOCENTE" '{"idCurso":2,"idAlumno":1,"nombreEvaluacion":"Evaluación 2","calificacion":15,"ponderacion":30,"numeroEvaluacion":2}'
probar "El administrador ve los alumnos de cualquier curso" 200 GET /cursos/2/alumnos "$ADMIN"
probar "El docente no entra a la ruta de alumnos del administrador" 403 GET /cursos/2/alumnos "$DOCENTE"
probar "El administrador registra nota en cualquier curso" 201 POST /notas "$ADMIN" '{"idCurso":2,"idAlumno":3,"nombreEvaluacion":"Evaluación 1","calificacion":14,"ponderacion":30,"numeroEvaluacion":1}'
probar "Editar la nota registrada" 200 PUT "/notas/$ID_NOTA" "$DOCENTE" '{"idCurso":1,"idAlumno":1,"nombreEvaluacion":"Examen final","calificacion":17.5,"ponderacion":40,"numeroEvaluacion":3}'
probar "Editar la nota con peso 50 % (suma 110 %)" 409 PUT "/notas/$ID_NOTA" "$DOCENTE" '{"idCurso":1,"idAlumno":1,"nombreEvaluacion":"Examen final","calificacion":17.5,"ponderacion":50,"numeroEvaluacion":3}'
probar "Eliminar la nota registrada" 204 DELETE "/notas/$ID_NOTA" "$DOCENTE"
probar "Registrar nota en una evaluación ya ocupada (Ev. 1 del alumno 3)" 409 POST /notas "$DOCENTE" '{"idCurso":1,"idAlumno":3,"nombreEvaluacion":"Evaluación 1","calificacion":15,"ponderacion":30,"numeroEvaluacion":1}'
probar "Registrar nota con número de evaluación 4" 400 POST /notas "$DOCENTE" '{"idCurso":1,"idAlumno":3,"nombreEvaluacion":"Evaluación 4","calificacion":15,"ponderacion":30,"numeroEvaluacion":4}'
# Al borrar la Ev. 1 del alumno 2 (nota 3 de los datos de prueba), su Ev. 2 sigue en la columna 2.
probar "Eliminar la Ev. 1 del alumno 2" 204 DELETE /notas/3 "$DOCENTE"
probar "Notas del curso después de borrar la Ev. 1" 200 GET "/notas?idCurso=1" "$DOCENTE"
grep -q '"idNota":4,"nombreEvaluacion":"Evaluación 2","numeroEvaluacion":2' /tmp/respuesta.json && echo "OK     la Ev. 2 sigue en la columna 2" || { FALLAS=$((FALLAS + 1)); echo "FALLA  la Ev. 2 cambió de columna"; }
probar "Registrar de nuevo la Ev. 1 que quedó libre" 201 POST /notas "$DOCENTE" '{"idCurso":1,"idAlumno":2,"nombreEvaluacion":"Evaluación 1","calificacion":13,"ponderacion":30,"numeroEvaluacion":1}'

echo "== Alumno"
probar "Mis cursos" 200 GET /alumno/cursos "$ALUMNO"
probar "Mis notas" 200 GET /alumno/notas "$ALUMNO"
grep -q 'Evaluación 2' /tmp/respuesta.json && echo "OK     el alumno ve sus notas" || { FALLAS=$((FALLAS + 1)); echo "FALLA  el alumno no ve sus notas"; }

echo
echo "Resultado: $OK correctas, $FALLAS con falla"
[ "$FALLAS" -eq 0 ]
