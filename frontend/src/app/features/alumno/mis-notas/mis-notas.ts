import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { PortalService } from '../../../core/services/portal.service';
import { Curso } from '../../../core/models/curso.model';
import { NotaCurso } from '../../../core/models/academico.model';
import { MAXIMO_NOTAS, agruparPor, notaEnEvaluacion, ponderacionUsada, promedioPonderado } from '../../../core/utils/promedio';
import { PromedioPipe } from '../../../shared/pipes/promedio.pipe';
import { CondicionNotaPipe } from '../../../shared/pipes/condicion-nota.pipe';
import { ColorNotaDirective } from '../../../shared/directives/color-nota.directive';

interface NotasDeCurso {
  curso: Curso;
  notas: NotaCurso[];
  promedio: number | null;
  avance: number;
}

/**
 * Consulta de notas del alumno: por cada curso en que está matriculado muestra sus evaluaciones,
 * el promedio ponderado y cuánto del peso total ya fue evaluado. Solo lectura.
 */
@Component({
  selector: 'app-mis-notas',
  imports: [DatePipe, DecimalPipe, PromedioPipe, CondicionNotaPipe, ColorNotaDirective],
  templateUrl: './mis-notas.html'
})
export class MisNotas implements OnInit {
  private portalService = inject(PortalService);

  readonly maximoNotas = MAXIMO_NOTAS;
  readonly evaluaciones = Array.from({ length: MAXIMO_NOTAS }, (_, i) => i);
  readonly notaEnEvaluacion = notaEnEvaluacion;
  readonly cursos = signal<Curso[]>([]);
  readonly notas = signal<NotaCurso[]>([]);
  readonly cargando = signal(true);
  readonly mensajeError = signal('');

  /** Cursos de su matrícula, más los cursos con notas que ya no estén en ella (por ejemplo, si se retiró). */
  readonly porCurso = computed<NotasDeCurso[]>(() => {
    const porId = agruparPor(this.notas(), n => n.curso.idCurso);
    const cursos = new Map(this.cursos().map(c => [c.idCurso, c]));
    for (const n of this.notas()) {
      if (!cursos.has(n.curso.idCurso)) {
        cursos.set(n.curso.idCurso, n.curso);
      }
    }
    return [...cursos.values()].map(curso => {
      const notas = porId.get(curso.idCurso) ?? [];
      return { curso, notas, promedio: promedioPonderado(notas), avance: ponderacionUsada(notas) };
    });
  });

  /** Promedio general: el promedio simple de los promedios de cada curso con notas. */
  readonly promedioGeneral = computed(() => {
    const promedios = this.porCurso().map(c => c.promedio).filter((p): p is number => p !== null);
    if (promedios.length === 0) {
      return null;
    }
    return Math.round((promedios.reduce((s, p) => s + p, 0) / promedios.length) * 100) / 100;
  });

  ngOnInit(): void {
    forkJoin({ cursos: this.portalService.cursosDelAlumno(), notas: this.portalService.notasDelAlumno() }).subscribe({
      next: ({ cursos, notas }) => {
        this.cursos.set(cursos);
        this.notas.set(notas);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }
}
