-- Base de datos del sistema de registro de notas.
-- Crea las 9 tablas del diagrama y las llena con datos de prueba.
-- Se puede ejecutar varias veces: borra la base y la vuelve a crear.
--
-- Contraseñas de prueba (guardadas con BCrypt):
--   administrador -> admin123
--   docentes      -> docente123
--   alumnos       -> alumno123

-- Las tildes se envían en UTF-8 aunque el cliente use otra codificación por defecto.
SET NAMES utf8mb4;

DROP DATABASE IF EXISTS bd_registro_notas;
CREATE DATABASE bd_registro_notas CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci;
USE bd_registro_notas;

-- ---------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------

CREATE TABLE rol (
  id_rol      INT AUTO_INCREMENT PRIMARY KEY,
  nombre_rol  VARCHAR(50) NOT NULL UNIQUE,
  descripcion TEXT
);

CREATE TABLE usuario (
  id_usuario     INT AUTO_INCREMENT PRIMARY KEY,
  dni            VARCHAR(8)   NOT NULL UNIQUE,
  nombre         VARCHAR(100) NOT NULL,
  apellido       VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  estado         TINYINT(1)   NOT NULL DEFAULT 1,
  fecha_creacion TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_rol         INT          NOT NULL,
  CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES rol (id_rol)
);

CREATE TABLE docente (
  id_docente      INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario      INT NOT NULL UNIQUE,
  especialidad    VARCHAR(150),
  grado_academico VARCHAR(100),
  telefono        VARCHAR(20),
  CONSTRAINT fk_docente_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
);

CREATE TABLE alumno (
  id_alumno        INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario       INT NOT NULL UNIQUE,
  dni_apoderado    VARCHAR(8),
  telefono         VARCHAR(20),
  fecha_nacimiento DATE,
  CONSTRAINT fk_alumno_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
);

CREATE TABLE seccion (
  id_seccion         INT AUTO_INCREMENT PRIMARY KEY,
  nombre_seccion     VARCHAR(50) NOT NULL,
  periodo_academico  VARCHAR(20) NOT NULL,
  capacidad_maxima   INT         NOT NULL,
  estado             TINYINT(1)  NOT NULL DEFAULT 1
);

CREATE TABLE matricula (
  id_matricula    INT AUTO_INCREMENT PRIMARY KEY,
  id_alumno       INT  NOT NULL,
  id_seccion      INT  NOT NULL,
  fecha_matricula DATE NOT NULL,
  estado          TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_matricula_alumno  FOREIGN KEY (id_alumno)  REFERENCES alumno (id_alumno),
  CONSTRAINT fk_matricula_seccion FOREIGN KEY (id_seccion) REFERENCES seccion (id_seccion)
);

CREATE TABLE curso (
  id_curso       INT AUTO_INCREMENT PRIMARY KEY,
  id_seccion     INT          NOT NULL,
  nombre         VARCHAR(150) NOT NULL,
  descripcion    TEXT,
  estado         TINYINT(1)   NOT NULL DEFAULT 1,
  fecha_creacion TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_curso_seccion FOREIGN KEY (id_seccion) REFERENCES seccion (id_seccion)
);

CREATE TABLE nota_curso (
  id_nota           INT AUTO_INCREMENT PRIMARY KEY,
  id_curso          INT           NOT NULL,
  id_alumno         INT           NOT NULL,
  nombre_evaluacion VARCHAR(100)  NOT NULL,
  calificacion      DECIMAL(5,2)  NOT NULL,
  ponderacion       DECIMAL(5,2)  NOT NULL,
  fecha_registro    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Columna agregada: posición fija de la nota (1, 2 o 3) para que no cambie al borrar otra.
  numero_evaluacion TINYINT       NOT NULL,
  CONSTRAINT fk_nota_curso  FOREIGN KEY (id_curso)  REFERENCES curso (id_curso),
  CONSTRAINT fk_nota_alumno FOREIGN KEY (id_alumno) REFERENCES alumno (id_alumno),
  CONSTRAINT uq_nota_numero UNIQUE (id_curso, id_alumno, numero_evaluacion),
  CONSTRAINT ck_nota_numero CHECK (numero_evaluacion BETWEEN 1 AND 3)
);

CREATE TABLE asignacion_curso (
  id_asignacion    INT AUTO_INCREMENT PRIMARY KEY,
  id_docente       INT        NOT NULL,
  id_curso         INT        NOT NULL,
  estado           TINYINT(1) NOT NULL DEFAULT 1,
  fecha_asignacion TIMESTAMP  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_asignacion_docente FOREIGN KEY (id_docente) REFERENCES docente (id_docente),
  CONSTRAINT fk_asignacion_curso   FOREIGN KEY (id_curso)   REFERENCES curso (id_curso)
);

-- ---------------------------------------------------------------
-- Datos de prueba
-- ---------------------------------------------------------------

INSERT INTO rol (id_rol, nombre_rol, descripcion) VALUES
(1, 'ADMIN',   'Administrador: gestiona usuarios, secciones, cursos, matrículas y asignaciones'),
(2, 'DOCENTE', 'Docente: consulta sus cursos y alumnos, y registra las notas'),
(3, 'ALUMNO',  'Alumno: consulta sus cursos y sus notas');

INSERT INTO usuario (id_usuario, dni, nombre, apellido, email, password_hash, estado, id_rol) VALUES
(1,  '10000001', 'Carlos',  'Ramírez Torres',  'admin@colegio.edu.pe',      '$2a$10$mpbB1E0i33zNsYTqw8FgFOkgjBZCXnYL.Lw69Hp50g2E.hXvtyS4i', 1, 1),
(2,  '20000001', 'María',   'Quispe Huamán',   'mquispe@colegio.edu.pe',    '$2a$10$WJB6pM9.6qLxdFt17GMMO.4xXAd3xd0tBil1uZX.wiLTH2EFZb9ea', 1, 2),
(3,  '20000002', 'Jorge',   'Salazar Vega',    'jsalazar@colegio.edu.pe',   '$2a$10$WJB6pM9.6qLxdFt17GMMO.4xXAd3xd0tBil1uZX.wiLTH2EFZb9ea', 1, 2),
(4,  '20000003', 'Lucía',   'Paredes Rojas',   'lparedes@colegio.edu.pe',   '$2a$10$WJB6pM9.6qLxdFt17GMMO.4xXAd3xd0tBil1uZX.wiLTH2EFZb9ea', 1, 2),
(5,  '30000001', 'Diego',   'Mendoza Flores',  'dmendoza@colegio.edu.pe',   '$2a$10$yy9lA2ZPIT5dQPQgrnQW/OwFLYiVKRuPFPsadL29TWD5qaMZcdWPm', 1, 3),
(6,  '30000002', 'Valeria', 'Castro Ríos',     'vcastro@colegio.edu.pe',    '$2a$10$yy9lA2ZPIT5dQPQgrnQW/OwFLYiVKRuPFPsadL29TWD5qaMZcdWPm', 1, 3),
(7,  '30000003', 'Mateo',   'Gutiérrez Luna',  'mgutierrez@colegio.edu.pe', '$2a$10$yy9lA2ZPIT5dQPQgrnQW/OwFLYiVKRuPFPsadL29TWD5qaMZcdWPm', 1, 3),
(8,  '30000004', 'Camila',  'Herrera Soto',    'cherrera@colegio.edu.pe',   '$2a$10$yy9lA2ZPIT5dQPQgrnQW/OwFLYiVKRuPFPsadL29TWD5qaMZcdWPm', 1, 3),
(9,  '30000005', 'Sebastián','Chávez Díaz',    'schavez@colegio.edu.pe',    '$2a$10$yy9lA2ZPIT5dQPQgrnQW/OwFLYiVKRuPFPsadL29TWD5qaMZcdWPm', 1, 3),
(10, '30000006', 'Ariana',  'Vargas Peña',     'avargas@colegio.edu.pe',    '$2a$10$yy9lA2ZPIT5dQPQgrnQW/OwFLYiVKRuPFPsadL29TWD5qaMZcdWPm', 1, 3);

INSERT INTO docente (id_docente, id_usuario, especialidad, grado_academico, telefono) VALUES
(1, 2, 'Matemática',            'Licenciada en Educación', '987654321'),
(2, 3, 'Comunicación e Inglés', 'Magíster en Educación',   '987654322'),
(3, 4, 'Ciencia y Tecnología',  'Licenciada en Biología',  '987654323');

INSERT INTO alumno (id_alumno, id_usuario, dni_apoderado, telefono, fecha_nacimiento) VALUES
(1, 5,  '40000001', '912345671', '2010-03-14'),
(2, 6,  '40000002', '912345672', '2010-07-02'),
(3, 7,  '40000003', '912345673', '2010-11-25'),
(4, 8,  '40000004', '912345674', '2011-01-19'),
(5, 9,  '40000005', '912345675', '2010-05-30'),
(6, 10, '40000006', '912345676', '2010-09-08');

INSERT INTO seccion (id_seccion, nombre_seccion, periodo_academico, capacidad_maxima, estado) VALUES
(1, '4to A', '2026-II', 30, 1),
(2, '4to B', '2026-II', 30, 1);

INSERT INTO matricula (id_alumno, id_seccion, fecha_matricula, estado) VALUES
(1, 1, '2026-08-03', 1),
(2, 1, '2026-08-03', 1),
(3, 1, '2026-08-04', 1),
(4, 2, '2026-08-03', 1),
(5, 2, '2026-08-04', 1),
(6, 2, '2026-08-05', 1);

INSERT INTO curso (id_curso, id_seccion, nombre, descripcion, estado) VALUES
(1, 1, 'Matemática',           'Álgebra, geometría y estadística', 1),
(2, 1, 'Comunicación',         'Comprensión lectora y redacción',  1),
(3, 1, 'Ciencia y Tecnología', 'Biología, química y física básica', 1),
(4, 2, 'Matemática',           'Álgebra, geometría y estadística', 1),
(5, 2, 'Inglés',               'Inglés nivel básico',              1);

INSERT INTO asignacion_curso (id_docente, id_curso, estado) VALUES
(1, 1, 1),
(1, 4, 1),
(2, 2, 1),
(2, 5, 1),
(3, 3, 1);

-- Cada alumno tiene como máximo 3 evaluaciones por curso.
-- La ponderación es el peso (en %) de la evaluación en el promedio.
-- numero_evaluacion indica en qué columna (1, 2 o 3) se muestra cada nota.
INSERT INTO nota_curso (id_curso, id_alumno, nombre_evaluacion, calificacion, ponderacion, numero_evaluacion) VALUES
(1, 1, 'Evaluación 1', 15.00, 30.00, 1),
(1, 1, 'Evaluación 2', 17.00, 30.00, 2),
(1, 2, 'Evaluación 1', 12.00, 30.00, 1),
(1, 2, 'Evaluación 2', 14.50, 30.00, 2),
(1, 3, 'Evaluación 1', 18.00, 30.00, 1),
(2, 1, 'Evaluación 1', 16.00, 50.00, 1),
(2, 2, 'Evaluación 1', 11.00, 50.00, 1),
(3, 3, 'Evaluación 1', 13.00, 40.00, 1),
(3, 2, 'Evaluación 1', 08.00, 40.00, 1),
(4, 4, 'Evaluación 1', 19.00, 30.00, 1),
(4, 5, 'Evaluación 1', 10.50, 30.00, 1),
(5, 6, 'Evaluación 1', 14.00, 50.00, 1),
-- Evaluaciones 2 y 3: todos tienen sus 3 notas, menos Diego en Matemática (4to A),
-- que tiene 2 para registrar la tercera durante la demo.
(1, 2, 'Evaluación 3', 13.00, 40.00, 3),
(1, 3, 'Evaluación 2', 16.00, 30.00, 2),
(1, 3, 'Evaluación 3', 17.00, 40.00, 3),
(2, 1, 'Evaluación 2', 15.00, 25.00, 2),
(2, 1, 'Evaluación 3', 17.00, 25.00, 3),
(2, 2, 'Evaluación 2', 12.00, 25.00, 2),
(2, 2, 'Evaluación 3', 13.00, 25.00, 3),
(3, 3, 'Evaluación 2', 14.00, 30.00, 2),
(3, 3, 'Evaluación 3', 12.00, 30.00, 3),
(3, 2, 'Evaluación 2', 09.00, 30.00, 2),
(3, 2, 'Evaluación 3', 10.00, 30.00, 3),
(4, 4, 'Evaluación 2', 18.00, 30.00, 2),
(4, 4, 'Evaluación 3', 20.00, 40.00, 3),
(4, 5, 'Evaluación 2', 11.00, 30.00, 2),
(4, 5, 'Evaluación 3', 12.00, 40.00, 3),
(5, 6, 'Evaluación 2', 15.00, 25.00, 2),
(5, 6, 'Evaluación 3', 16.00, 25.00, 3);
