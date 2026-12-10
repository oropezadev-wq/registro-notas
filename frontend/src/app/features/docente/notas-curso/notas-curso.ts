import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, forkJoin, map } from 'rxjs';
import { PortalService } from '../../../core/services/portal.service';
import { CursoService } from '../../../core/services/curso.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotaService } from '../../../core/services/nota.service';
import { Curso } from '../../../core/models/curso.model';
import { Alumno, NotaCurso, NotaRequest } from '../../../core/models/academico.model';
import { AcademicoValidators } from '../../../core/validators/academico.validators';
import { UsuarioValidators } from '../../../core/validators/usuario.validators';
import {
  MAXIMO_NOTAS, NOTA_APROBATORIA, agruparPor, notaEnEvaluacion, ponderacionDisponible, ponderacionUsada, promedioPonderado
} from '../../../core/utils/promedio';
import { CondicionNotaPipe } from '../../../shared/pipes/condicion-nota.pipe';
import { ColorNotaDirective } from '../../../shared/directives/color-nota.directive';
import { Mensajes } from '../../../shared/components/mensajes';
import { coincidePersona } from '../../../core/utils/busqueda';

/** Fila de la tabla: un alumno con sus notas del curso. */
interface FilaAlumno {
  alumno: Alumno;
  notas: NotaCurso[];
  promedio: number | null;
  ponderacionUsada: number;
}

/**
 * Registro de notas de un curso. La usan el docente (sus cursos) y el administrador (cualquier curso).
 * Cada alumno tiene hasta 3 evaluaciones; la suma de sus ponderaciones no pasa de 100 %.
 * El promedio es ponderado sobre el 100 %: una evaluación pendiente cuenta 0.
 * Cada nota queda en su columna (Ev. 1, 2 o 3) aunque se borre otra.
 */
@Component({
  selector: 'app-notas-curso',
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe, CondicionNotaPipe, ColorNotaDirective, Mensajes],
  templateUrl: './notas-curso.html'
})
export class NotasCurso implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private portalService = inject(PortalService);
  private cursoService = inject(CursoService);
  private notaService = inject(NotaService);
  private destroyRef = inject(DestroyRef);

  readonly maximoNotas = MAXIMO_NOTAS;
  readonly notaAprobatoria = NOTA_APROBATORIA;
  readonly evaluaciones = Array.from({ length: MAXIMO_NOTAS }, (_, i) => i);
  readonly notaEnEvaluacion = notaEnEvaluacion;
  readonly idCurso = Number(this.route.snapshot.paramMap.get('idCurso'));
  /** El administrador entra desde /admin/notas; el docente, desde /docente. */
  readonly esAdmin = inject(AuthService).tieneRol(['ADMIN']);

  readonly curso = signal<Curso | null>(null);
  readonly alumnos = signal<Alumno[]>([]);
  readonly notas = signal<NotaCurso[]>([]);
  readonly editando = signal<NotaCurso | null>(null);
  readonly idAlumnoSeleccionado = signal<number | null>(null);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mensajeExito = signal('');
  readonly mensajeError = signal('');

  readonly filas = computed<FilaAlumno[]>(() => {
    const porAlumno = agruparPor(this.notas(), n => n.alumno.idAlumno);
    return this.alumnos()
      .map(alumno => {
        const notas = porAlumno.get(alumno.idAlumno) ?? [];
        return { alumno, notas, promedio: promedioPonderado(notas), ponderacionUsada: ponderacionUsada(notas) };
      })
      .sort((a, b) => a.alumno.usuario.apellido.localeCompare(b.alumno.usuario.apellido));
  });

  /** Texto del buscador de la tabla: DNI, nombre o apellido del alumno. */
  readonly filtroTexto = signal('');
  readonly filasVisibles = computed(() => this.filas().filter(f => coincidePersona(f.alumno.usuario, this.filtroTexto())));

  readonly resumen = computed(() => {
    const promedios = this.filas().map(f => f.promedio).filter((p): p is number => p !== null);
    const promedioCurso = promedios.length
      ? Math.round((promedios.reduce((s, p) => s + p, 0) / promedios.length) * 100) / 100
      : null;
    return {
      alumnos: this.filas().length,
      promedioCurso,
      aprobados: promedios.filter(p => p >= NOTA_APROBATORIA).length,
      desaprobados: promedios.filter(p => p < NOTA_APROBATORIA).length
    };
  });

  /** Notas que ya tiene el alumno elegido en el formulario (sin contar la que se edita). */
  private readonly notasDelSeleccionado = computed(() => {
    const id = this.idAlumnoSeleccionado();
    const editada = this.editando()?.idNota;
    return this.notas().filter(n => n.alumno.idAlumno === id && n.idNota !== editada);
  });

  /** % de ponderación que todavía se puede usar para el alumno elegido. */
  readonly disponible = computed(() => ponderacionDisponible(this.notasDelSeleccionado()));
  /** Evaluaciones (1, 2 o 3) que el alumno elegido ya tiene ocupadas. */
  ocupada(numero: number): boolean {
    return notaEnEvaluacion(this.notasDelSeleccionado(), numero) !== undefined;
  }

  readonly alumnoCompleto = computed(() => !this.editando() && this.notasDelSeleccionado().length >= MAXIMO_NOTAS);

  readonly formulario = this.fb.group({
    idAlumno: this.fb.control<number | null>(null, Validators.required),
    numeroEvaluacion: this.fb.control<number | null>(null, Validators.required),
    nombreEvaluacion: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100),
      UsuarioValidators.sinSoloEspacios()]),
    calificacion: this.fb.control<number | null>(null, [Validators.required, Validators.min(0), Validators.max(20),
      AcademicoValidators.maximoDosDecimales()]),
    ponderacion: this.fb.control<number | null>(null, [Validators.required, Validators.min(1), Validators.max(100),
      AcademicoValidators.maximoDosDecimales(), AcademicoValidators.ponderacionDisponible(() => this.disponible())])
  });

  ngOnInit(): void {
    this.formulario.controls.idAlumno.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(id => {
        this.idAlumnoSeleccionado.set(id === null ? null : Number(id));
        this.formulario.controls.ponderacion.updateValueAndValidity();
        if (!this.editando() && id !== null) {
          this.formulario.controls.numeroEvaluacion.setValue(null);
          this.sugerirEvaluacion();
        }
      });
    // Si el nombre es el propuesto ("Evaluación N") o está vacío, sigue al número elegido.
    this.formulario.controls.numeroEvaluacion.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(numero => {
        const nombre = this.formulario.controls.nombreEvaluacion;
        if (numero !== null && (!nombre.value || /^Evaluación [1-3]$/.test(nombre.value))) {
          nombre.setValue(`Evaluación ${numero}`);
        }
      });
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    // El docente usa su portal; el administrador consulta el curso directamente.
    const curso: Observable<Curso | null> = this.esAdmin
      ? this.cursoService.buscar(this.idCurso)
      : this.portalService.cursosDelDocente().pipe(map(cursos => cursos.find(c => c.idCurso === this.idCurso) ?? null));
    const alumnos = this.esAdmin
      ? this.cursoService.alumnosDelCurso(this.idCurso)
      : this.portalService.alumnosDelCurso(this.idCurso);

    forkJoin({ curso, alumnos, notas: this.notaService.listarPorCurso(this.idCurso) }).subscribe({
      next: ({ curso, alumnos, notas }) => {
        this.curso.set(curso);
        this.alumnos.set(alumnos);
        this.notas.set(notas);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }

  /** Prepara el formulario para agregar una nota al alumno de la fila. */
  agregarNota(fila: FilaAlumno): void {
    this.nuevo();
    this.formulario.controls.idAlumno.setValue(fila.alumno.idAlumno);
    this.desplazarAlFormulario();
  }

  editarNota(nota: NotaCurso): void {
    this.limpiarMensajes();
    this.editando.set(nota);
    this.formulario.reset({
      idAlumno: nota.alumno.idAlumno,
      numeroEvaluacion: nota.numeroEvaluacion,
      nombreEvaluacion: nota.nombreEvaluacion,
      calificacion: Number(nota.calificacion),
      ponderacion: Number(nota.ponderacion)
    });
    this.formulario.controls.idAlumno.disable();
    this.desplazarAlFormulario();
  }

  nuevo(): void {
    this.editando.set(null);
    this.formulario.reset();
    this.formulario.controls.idAlumno.enable();
  }

  guardar(): void {
    if (this.alumnoCompleto()) {
      this.mensajeError.set(`El alumno ya tiene ${MAXIMO_NOTAS} notas en este curso.`);
      return;
    }
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valor = this.formulario.getRawValue();
    const datos: NotaRequest = {
      idCurso: this.idCurso,
      idAlumno: Number(valor.idAlumno),
      nombreEvaluacion: valor.nombreEvaluacion.trim(),
      calificacion: Number(valor.calificacion),
      ponderacion: Number(valor.ponderacion),
      numeroEvaluacion: Number(valor.numeroEvaluacion)
    };
    const nota = this.editando();
    this.guardando.set(true);
    this.limpiarMensajes();
    const peticion = nota ? this.notaService.actualizar(nota.idNota, datos) : this.notaService.registrar(datos);

    peticion.subscribe({
      next: guardada => {
        this.mensajeExito.set(`Se ${nota ? 'actualizó' : 'registró'} "${guardada.nombreEvaluacion}" de ` +
          `${guardada.alumno.usuario.nombre} ${guardada.alumno.usuario.apellido}: ${guardada.calificacion}.`);
        this.guardando.set(false);
        this.nuevo();
        this.recargarNotas();
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.guardando.set(false);
      }
    });
  }

  eliminarNota(nota: NotaCurso): void {
    if (!confirm(`¿Eliminar "${nota.nombreEvaluacion}" (${nota.calificacion}) de ` +
      `${nota.alumno.usuario.nombre} ${nota.alumno.usuario.apellido}?`)) {
      return;
    }
    this.limpiarMensajes();
    this.notaService.eliminar(nota.idNota).subscribe({
      next: () => {
        this.mensajeExito.set(`Se eliminó "${nota.nombreEvaluacion}".`);
        if (this.editando()?.idNota === nota.idNota) {
          this.nuevo();
        }
        this.recargarNotas();
      },
      error: (error: Error) => this.mensajeError.set(error.message)
    });
  }

  invalido(campo: keyof typeof this.formulario.controls): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && control.touched;
  }

  tieneError(campo: keyof typeof this.formulario.controls, error: string): boolean {
    return this.formulario.controls[campo].hasError(error);
  }

  /** Propone la primera evaluación libre, su nombre "Evaluación N" y el % que queda, para escribir menos. */
  private sugerirEvaluacion(): void {
    const libre = this.evaluaciones.map(i => i + 1).find(numero => !this.ocupada(numero));
    if (libre === undefined) {
      return;
    }
    this.formulario.controls.numeroEvaluacion.setValue(libre);
    const esLaUltima = this.notasDelSeleccionado().length + 1 === MAXIMO_NOTAS;
    if (this.formulario.controls.ponderacion.value === null && this.disponible() > 0) {
      const sugerida = esLaUltima ? this.disponible() : Math.min(this.disponible(), 30);
      this.formulario.controls.ponderacion.setValue(sugerida);
    }
  }

  private recargarNotas(): void {
    this.notaService.listarPorCurso(this.idCurso).subscribe({
      next: notas => this.notas.set(notas),
      error: (error: Error) => this.mensajeError.set(error.message)
    });
  }

  private desplazarAlFormulario(): void {
    document.getElementById('formulario-nota')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private limpiarMensajes(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
  }
}
