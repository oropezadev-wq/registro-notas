import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { coincidePersona } from '../../../core/utils/busqueda';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AsignacionService } from '../../../core/services/asignacion.service';
import { DocenteService } from '../../../core/services/docente.service';
import { CursoService } from '../../../core/services/curso.service';
import { Curso } from '../../../core/models/curso.model';
import { AsignacionCurso, Docente } from '../../../core/models/academico.model';
import { Mensajes } from '../../../shared/components/mensajes';

/**
 * Asignación de docentes a cursos. El docente solo ve y califica los cursos que tiene asignados.
 * Desactivar quita el acceso del docente sin borrar el registro.
 */
@Component({
  selector: 'app-asignaciones',
  imports: [ReactiveFormsModule, DatePipe, Mensajes],
  templateUrl: './asignaciones.html'
})
export class Asignaciones implements OnInit {
  private fb = inject(FormBuilder);
  private asignacionService = inject(AsignacionService);
  private docenteService = inject(DocenteService);
  private cursoService = inject(CursoService);

  readonly asignaciones = signal<AsignacionCurso[]>([]);
  readonly docentes = signal<Docente[]>([]);
  readonly cursos = signal<Curso[]>([]);
  readonly filtroDocente = signal<number | null>(null);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mensajeExito = signal('');
  readonly mensajeError = signal('');

  readonly docentesActivos = computed(() => this.docentes().filter(d => d.usuario.estado));
  readonly cursosActivos = computed(() => this.cursos().filter(c => c.estado));

  /** Texto del buscador: DNI, nombre o apellido del docente. */
  readonly filtroTexto = signal('');

  readonly asignacionesFiltradas = computed(() => {
    const idDocente = this.filtroDocente();
    return this.asignaciones().filter(a =>
      (!idDocente || a.docente.idDocente === idDocente) && coincidePersona(a.docente.usuario, this.filtroTexto()));
  });

  readonly formulario = this.fb.group({
    idDocente: this.fb.control<number | null>(null, Validators.required),
    idCurso: this.fb.control<number | null>(null, Validators.required)
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      asignaciones: this.asignacionService.listar(),
      docentes: this.docenteService.listar(),
      cursos: this.cursoService.listar()
    }).subscribe({
      next: ({ asignaciones, docentes, cursos }) => {
        this.asignaciones.set(asignaciones);
        this.docentes.set(docentes);
        this.cursos.set(cursos);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }

  asignar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { idDocente, idCurso } = this.formulario.getRawValue();
    const repetida = this.asignaciones().some(a =>
      a.estado && a.docente.idDocente === idDocente && a.curso.idCurso === idCurso);
    if (repetida) {
      this.mensajeError.set('El docente ya tiene asignado ese curso.');
      return;
    }
    this.guardando.set(true);
    this.limpiarMensajes();
    this.asignacionService.crear({
      docente: { idDocente: Number(idDocente) },
      curso: { idCurso: Number(idCurso) },
      estado: true
    }).subscribe({
      next: a => {
        this.mensajeExito.set(`Se asignó ${a.curso.nombre} (${a.curso.seccion.nombreSeccion}) a ` +
          `${a.docente.usuario.nombre} ${a.docente.usuario.apellido}.`);
        this.guardando.set(false);
        this.formulario.reset({ idDocente, idCurso: null });
        this.cargar();
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.guardando.set(false);
      }
    });
  }

  cambiarEstado(a: AsignacionCurso): void {
    const texto = `${a.curso.nombre} (${a.curso.seccion.nombreSeccion}) de ${a.docente.usuario.nombre} ${a.docente.usuario.apellido}`;
    if (a.estado && !confirm(`¿Desactivar la asignación de ${texto}? El docente dejará de ver el curso.`)) {
      return;
    }
    this.limpiarMensajes();
    this.asignacionService.actualizar(a.idAsignacion, {
      docente: { idDocente: a.docente.idDocente },
      curso: { idCurso: a.curso.idCurso },
      estado: !a.estado
    }).subscribe({
      next: () => {
        this.mensajeExito.set(`Asignación ${a.estado ? 'desactivada' : 'reactivada'}: ${texto}.`);
        this.cargar();
      },
      error: (error: Error) => this.mensajeError.set(error.message)
    });
  }

  eliminar(a: AsignacionCurso): void {
    if (!confirm(`¿Eliminar la asignación de ${a.curso.nombre} a ${a.docente.usuario.nombre} ${a.docente.usuario.apellido}?`)) {
      return;
    }
    this.limpiarMensajes();
    this.asignacionService.eliminar(a.idAsignacion).subscribe({
      next: () => {
        this.mensajeExito.set('Se eliminó la asignación.');
        this.cargar();
      },
      error: (error: Error) => this.mensajeError.set(error.message)
    });
  }

  filtrarPorDocente(valor: string): void {
    this.filtroDocente.set(valor ? Number(valor) : null);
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
