import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { CursoService } from '../../../core/services/curso.service';
import { SeccionService } from '../../../core/services/seccion.service';
import { Curso, Seccion } from '../../../core/models/curso.model';
import { CursoRequest } from '../../../core/models/academico.model';
import { UsuarioValidators } from '../../../core/validators/usuario.validators';
import { EstadoTextoPipe } from '../../../shared/pipes/estado-texto.pipe';
import { Mensajes } from '../../../shared/components/mensajes';

/** Mantenimiento de cursos: cada curso pertenece a una sección. */
@Component({
  selector: 'app-cursos',
  imports: [ReactiveFormsModule, EstadoTextoPipe, Mensajes],
  templateUrl: './cursos.html'
})
export class Cursos implements OnInit {
  private fb = inject(FormBuilder);
  private cursoService = inject(CursoService);
  private seccionService = inject(SeccionService);

  readonly cursos = signal<Curso[]>([]);
  readonly secciones = signal<Seccion[]>([]);
  readonly editando = signal<Curso | null>(null);
  readonly filtroSeccion = signal<number | null>(null);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mensajeExito = signal('');
  readonly mensajeError = signal('');

  readonly cursosFiltrados = computed(() => {
    const idSeccion = this.filtroSeccion();
    return idSeccion ? this.cursos().filter(c => c.seccion.idSeccion === idSeccion) : this.cursos();
  });

  /** Al registrar solo se ofrecen secciones activas; al editar se mantiene la sección actual aunque esté inactiva. */
  readonly seccionesParaElegir = computed(() => {
    const actual = this.editando()?.seccion.idSeccion;
    return this.secciones().filter(s => s.estado || s.idSeccion === actual);
  });

  readonly formulario = this.fb.group({
    nombre: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(150),
      UsuarioValidators.sinSoloEspacios()]),
    descripcion: this.fb.nonNullable.control('', Validators.maxLength(500)),
    idSeccion: this.fb.control<number | null>(null, Validators.required),
    estado: this.fb.nonNullable.control(true)
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({ cursos: this.cursoService.listar(), secciones: this.seccionService.listar() }).subscribe({
      next: ({ cursos, secciones }) => {
        this.cursos.set(cursos);
        this.secciones.set(secciones);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }

  guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valor = this.formulario.getRawValue();
    const datos: CursoRequest = {
      nombre: valor.nombre.trim(),
      descripcion: valor.descripcion.trim() || null,
      seccion: { idSeccion: Number(valor.idSeccion) },
      estado: valor.estado
    };
    const curso = this.editando();
    this.guardando.set(true);
    this.limpiarMensajes();
    const peticion = curso ? this.cursoService.actualizar(curso.idCurso, datos) : this.cursoService.crear(datos);

    peticion.subscribe({
      next: guardado => {
        this.mensajeExito.set(`Se ${curso ? 'actualizó' : 'registró'} el curso ${guardado.nombre} ` +
          `(${guardado.seccion.nombreSeccion}).`);
        this.guardando.set(false);
        this.nuevo();
        this.cargar();
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.guardando.set(false);
      }
    });
  }

  editar(curso: Curso): void {
    this.limpiarMensajes();
    this.editando.set(curso);
    this.formulario.reset({
      nombre: curso.nombre,
      descripcion: curso.descripcion ?? '',
      idSeccion: curso.seccion.idSeccion,
      estado: curso.estado
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  nuevo(): void {
    this.editando.set(null);
    this.formulario.reset();
  }

  eliminar(curso: Curso): void {
    if (!confirm(`¿Eliminar el curso ${curso.nombre} de ${curso.seccion.nombreSeccion}?`)) {
      return;
    }
    this.limpiarMensajes();
    this.cursoService.eliminar(curso.idCurso).subscribe({
      next: () => {
        this.mensajeExito.set(`Se eliminó el curso ${curso.nombre}.`);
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
