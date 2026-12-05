import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { SeccionService } from '../../../core/services/seccion.service';
import { MatriculaService } from '../../../core/services/matricula.service';
import { Seccion } from '../../../core/models/curso.model';
import { Matricula, SeccionRequest } from '../../../core/models/academico.model';
import { AcademicoValidators } from '../../../core/validators/academico.validators';
import { UsuarioValidators } from '../../../core/validators/usuario.validators';
import { EstadoTextoPipe } from '../../../shared/pipes/estado-texto.pipe';
import { SoloNumerosDirective } from '../../../shared/directives/solo-numeros.directive';
import { Mensajes } from '../../../shared/components/mensajes';
import { ordenarNombreSeccion, periodoActual, periodosDisponibles } from '../../../core/utils/seccion';

/** Mantenimiento de secciones: registrar, listar, editar y eliminar. Muestra cuántos matriculados tiene cada una. */
@Component({
  selector: 'app-secciones',
  imports: [ReactiveFormsModule, EstadoTextoPipe, SoloNumerosDirective, Mensajes],
  templateUrl: './secciones.html'
})
export class Secciones implements OnInit {
  private fb = inject(FormBuilder);
  private seccionService = inject(SeccionService);
  private matriculaService = inject(MatriculaService);

  readonly secciones = signal<Seccion[]>([]);
  readonly matriculas = signal<Matricula[]>([]);
  readonly editando = signal<Seccion | null>(null);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mensajeExito = signal('');
  readonly mensajeError = signal('');

  /** Matrículas activas por sección, para mostrar "ocupados / capacidad". */
  readonly matriculados = computed(() => {
    const conteo = new Map<number, number>();
    for (const m of this.matriculas()) {
      if (m.estado) {
        conteo.set(m.seccion.idSeccion, (conteo.get(m.seccion.idSeccion) ?? 0) + 1);
      }
    }
    return conteo;
  });

  /** Periodos para elegir (año actual y siguiente); al editar se agrega el de la sección si no está. */
  readonly periodos = computed(() => {
    const lista = periodosDisponibles(new Date().getFullYear());
    const actual = this.editando()?.periodoAcademico;
    return actual && !lista.includes(actual) ? [actual, ...lista] : lista;
  });

  readonly formulario = this.fb.nonNullable.group({
    nombreSeccion: ['', [Validators.required, Validators.maxLength(50), UsuarioValidators.sinSoloEspacios()]],
    periodoAcademico: [periodoActual(new Date()), [Validators.required, Validators.maxLength(20), AcademicoValidators.periodoAcademico()]],
    capacidadMaxima: [30, [Validators.required, Validators.min(1), Validators.max(60)]],
    estado: [true]
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({ secciones: this.seccionService.listar(), matriculas: this.matriculaService.listar() }).subscribe({
      next: ({ secciones, matriculas }) => {
        this.secciones.set(secciones);
        this.matriculas.set(matriculas);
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
    this.ordenarNombre();
    const valor = this.formulario.getRawValue();
    const repetida = this.secciones().some(s =>
      s.idSeccion !== this.editando()?.idSeccion &&
      s.nombreSeccion.toLowerCase() === valor.nombreSeccion.toLowerCase() &&
      s.periodoAcademico === valor.periodoAcademico);
    if (repetida) {
      this.mensajeError.set(`Ya existe la sección ${valor.nombreSeccion} en el periodo ${valor.periodoAcademico}.`);
      return;
    }
    const ocupados = this.editando() ? this.matriculados().get(this.editando()!.idSeccion) ?? 0 : 0;
    if (Number(valor.capacidadMaxima) < ocupados) {
      this.mensajeError.set(`La sección ya tiene ${ocupados} alumnos matriculados; la capacidad no puede ser menor.`);
      return;
    }
    const datos: SeccionRequest = {
      nombreSeccion: valor.nombreSeccion.trim(),
      periodoAcademico: valor.periodoAcademico.trim(),
      capacidadMaxima: Number(valor.capacidadMaxima),
      estado: valor.estado
    };
    const seccion = this.editando();
    this.guardando.set(true);
    this.limpiarMensajes();
    const peticion = seccion
      ? this.seccionService.actualizar(seccion.idSeccion, datos)
      : this.seccionService.crear(datos);

    peticion.subscribe({
      next: guardada => {
        this.mensajeExito.set(`Se ${seccion ? 'actualizó' : 'registró'} la sección ${guardada.nombreSeccion}.`);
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

  editar(seccion: Seccion): void {
    this.limpiarMensajes();
    this.editando.set(seccion);
    this.formulario.reset({
      nombreSeccion: seccion.nombreSeccion,
      periodoAcademico: seccion.periodoAcademico,
      capacidadMaxima: seccion.capacidadMaxima,
      estado: seccion.estado
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  nuevo(): void {
    this.editando.set(null);
    this.formulario.reset();
  }

  /** Al salir del campo: "3ro  a" queda "3ro A", con el mismo estilo de las demás secciones. */
  ordenarNombre(): void {
    const control = this.formulario.controls.nombreSeccion;
    control.setValue(ordenarNombreSeccion(control.value));
  }

  eliminar(seccion: Seccion): void {
    if (!confirm(`¿Eliminar la sección ${seccion.nombreSeccion} (${seccion.periodoAcademico})?`)) {
      return;
    }
    this.limpiarMensajes();
    this.seccionService.eliminar(seccion.idSeccion).subscribe({
      next: () => {
        this.mensajeExito.set(`Se eliminó la sección ${seccion.nombreSeccion}.`);
        this.cargar();
      },
      error: (error: Error) => this.mensajeError.set(error.message)
    });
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
