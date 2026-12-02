import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatriculaService } from '../../../core/services/matricula.service';
import { AlumnoService } from '../../../core/services/alumno.service';
import { SeccionService } from '../../../core/services/seccion.service';
import { Seccion } from '../../../core/models/curso.model';
import { Alumno, Matricula } from '../../../core/models/academico.model';
import { Mensajes } from '../../../shared/components/mensajes';

/** Fecha de hoy en formato yyyy-MM-dd (hora local), para el campo de fecha. */
function hoy(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Matrícula de alumnos en secciones. La API no deja matricular dos veces al alumno en la
 * misma sección ni pasar la capacidad; aquí además se avisa antes de enviar.
 * Retirar deja la matrícula inactiva (conserva el historial); eliminar la borra.
 */
@Component({
  selector: 'app-matriculas',
  imports: [ReactiveFormsModule, DatePipe, Mensajes],
  templateUrl: './matriculas.html'
})
export class Matriculas implements OnInit {
  private fb = inject(FormBuilder);
  private matriculaService = inject(MatriculaService);
  private alumnoService = inject(AlumnoService);
  private seccionService = inject(SeccionService);

  readonly matriculas = signal<Matricula[]>([]);
  readonly alumnos = signal<Alumno[]>([]);
  readonly secciones = signal<Seccion[]>([]);
  readonly filtroSeccion = signal<number | null>(null);
  readonly filtroTexto = signal('');
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mensajeExito = signal('');
  readonly mensajeError = signal('');

  readonly alumnosActivos = computed(() => this.alumnos().filter(a => a.usuario.estado));
  readonly seccionesActivas = computed(() => this.secciones().filter(s => s.estado));

  readonly ocupados = computed(() => {
    const conteo = new Map<number, number>();
    for (const m of this.matriculas()) {
      if (m.estado) {
        conteo.set(m.seccion.idSeccion, (conteo.get(m.seccion.idSeccion) ?? 0) + 1);
      }
    }
    return conteo;
  });

  readonly matriculasFiltradas = computed(() => {
    const idSeccion = this.filtroSeccion();
    const texto = this.filtroTexto().trim().toLowerCase();
    return this.matriculas().filter(m =>
      (!idSeccion || m.seccion.idSeccion === idSeccion) &&
      (!texto || `${m.alumno.usuario.dni} ${m.alumno.usuario.nombre} ${m.alumno.usuario.apellido}`
        .toLowerCase().includes(texto)));
  });

  readonly formulario = this.fb.group({
    idAlumno: this.fb.control<number | null>(null, Validators.required),
    idSeccion: this.fb.control<number | null>(null, Validators.required),
    fechaMatricula: this.fb.nonNullable.control(hoy(), Validators.required)
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      matriculas: this.matriculaService.listar(),
      alumnos: this.alumnoService.listar(),
      secciones: this.seccionService.listar()
    }).subscribe({
      next: ({ matriculas, alumnos, secciones }) => {
        this.matriculas.set(matriculas);
        this.alumnos.set(alumnos);
        this.secciones.set(secciones);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }

  /** Texto de la opción de sección con los cupos que quedan. */
  cupos(seccion: Seccion): number {
    return seccion.capacidadMaxima - (this.ocupados().get(seccion.idSeccion) ?? 0);
  }

  matricular(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { idAlumno, idSeccion, fechaMatricula } = this.formulario.getRawValue();
    const yaMatriculado = this.matriculas().some(m =>
      m.estado && m.alumno.idAlumno === idAlumno && m.seccion.idSeccion === idSeccion);
    if (yaMatriculado) {
      this.mensajeError.set('El alumno ya está matriculado en esa sección.');
      return;
    }
    this.guardando.set(true);
    this.limpiarMensajes();
    this.matriculaService.crear({
      alumno: { idAlumno: Number(idAlumno) },
      seccion: { idSeccion: Number(idSeccion) },
      fechaMatricula
    }).subscribe({
      next: m => {
        this.mensajeExito.set(`Se matriculó a ${m.alumno.usuario.nombre} ${m.alumno.usuario.apellido} ` +
          `en ${m.seccion.nombreSeccion}.`);
        this.guardando.set(false);
        this.formulario.reset({ idAlumno: null, idSeccion: idSeccion, fechaMatricula: hoy() });
        this.cargar();
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.guardando.set(false);
      }
    });
  }

  /** Retira o reactiva la matrícula. */
  cambiarEstado(m: Matricula): void {
    const nombre = `${m.alumno.usuario.nombre} ${m.alumno.usuario.apellido}`;
    if (m.estado && !confirm(`¿Retirar a ${nombre} de ${m.seccion.nombreSeccion}? Sus notas se conservan.`)) {
      return;
    }
    this.limpiarMensajes();
    this.matriculaService.cambiarEstado(m.idMatricula, !m.estado).subscribe({
      next: () => {
        this.mensajeExito.set(`${nombre}: matrícula ${m.estado ? 'retirada' : 'reactivada'}.`);
        this.cargar();
      },
      error: (error: Error) => this.mensajeError.set(error.message)
    });
  }

  eliminar(m: Matricula): void {
    const nombre = `${m.alumno.usuario.nombre} ${m.alumno.usuario.apellido}`;
    if (!confirm(`¿Eliminar la matrícula de ${nombre} en ${m.seccion.nombreSeccion}? Esta acción no se puede deshacer.`)) {
      return;
    }
    this.limpiarMensajes();
    this.matriculaService.eliminar(m.idMatricula).subscribe({
      next: () => {
        this.mensajeExito.set(`Se eliminó la matrícula de ${nombre}.`);
        this.cargar();
      },
      error: (error: Error) => this.mensajeError.set(error.message)
    });
  }

  filtrarPorSeccion(valor: string): void {
    this.filtroSeccion.set(valor ? Number(valor) : null);
  }

  invalido(campo: keyof typeof this.formulario.controls): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && control.touched;
  }

  private limpiarMensajes(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
  }
}
