import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { CursoService } from '../../../core/services/curso.service';
import { MatriculaService } from '../../../core/services/matricula.service';
import { AsignacionService } from '../../../core/services/asignacion.service';
import { NotaService } from '../../../core/services/nota.service';
import { NOTA_APROBATORIA } from '../../../core/utils/promedio';
import { DatosReporte, porcentaje, reportarPorSeccion } from '../../../core/utils/reporte';
import { ColorNotaDirective } from '../../../shared/directives/color-nota.directive';
import { Mensajes } from '../../../shared/components/mensajes';

/**
 * Reporte de rendimiento del administrador: promedio, aprobados y desaprobados
 * de cada curso, agrupados por sección y filtrables por periodo académico.
 */
@Component({
  selector: 'app-reportes',
  imports: [DecimalPipe, ColorNotaDirective, Mensajes],
  templateUrl: './reportes.html'
})
export class Reportes implements OnInit {
  private cursoService = inject(CursoService);
  private matriculaService = inject(MatriculaService);
  private asignacionService = inject(AsignacionService);
  private notaService = inject(NotaService);

  readonly notaAprobatoria = NOTA_APROBATORIA;
  readonly datos = signal<DatosReporte | null>(null);
  readonly periodo = signal('');
  readonly cargando = signal(true);
  readonly mensajeError = signal('');
  readonly mensajeExito = signal('');

  readonly secciones = computed(() => {
    const datos = this.datos();
    return datos ? reportarPorSeccion(datos) : [];
  });

  readonly periodos = computed(() => [...new Set(this.secciones().map(s => s.periodo))]);

  readonly seccionesFiltradas = computed(() => {
    const periodo = this.periodo();
    return this.secciones().filter(s => !periodo || s.periodo === periodo);
  });

  /** Totales de lo que se ve en pantalla (según el periodo elegido). */
  readonly totales = computed(() => {
    const secciones = this.seccionesFiltradas();
    const evaluados = secciones.reduce((s, x) => s + x.evaluados, 0);
    const aprobados = secciones.reduce((s, x) => s + x.aprobados, 0);
    const sumaPromedios = secciones.reduce((s, x) => s + (x.promedio ?? 0) * x.evaluados, 0);
    return {
      cursos: secciones.reduce((s, x) => s + x.cursos.length, 0),
      matriculados: secciones.reduce((s, x) => s + x.matriculados, 0),
      promedio: evaluados === 0 ? null : Math.round((sumaPromedios / evaluados) * 100) / 100,
      porcentajeAprobados: porcentaje(aprobados, evaluados)
    };
  });

  ngOnInit(): void {
    this.cargar();
  }

  /** Trae cursos, matrículas y asignaciones; luego las notas de cada curso activo en paralelo. */
  cargar(): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    forkJoin({
      cursos: this.cursoService.listar(),
      matriculas: this.matriculaService.listar(),
      asignaciones: this.asignacionService.listar()
    }).pipe(
      switchMap(base => {
        const activos = base.cursos.filter(c => c.estado);
        const notas$ = activos.length
          ? forkJoin(activos.map(c => this.notaService.listarPorCurso(c.idCurso))).pipe(map(listas => listas.flat()))
          : of([]);
        return notas$.pipe(map(notas => ({ ...base, notas })));
      })
    ).subscribe({
      next: datos => {
        this.datos.set(datos);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }

  elegirPeriodo(valor: string): void {
    this.periodo.set(valor);
  }

  imprimir(): void {
    window.print();
  }
}
