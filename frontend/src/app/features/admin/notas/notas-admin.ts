import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CursoService } from '../../../core/services/curso.service';
import { AsignacionService } from '../../../core/services/asignacion.service';
import { Curso } from '../../../core/models/curso.model';
import { AsignacionCurso } from '../../../core/models/academico.model';

/** El administrador elige cualquier curso activo para registrar, editar o eliminar sus notas. */
@Component({
  selector: 'app-notas-admin',
  imports: [RouterLink],
  templateUrl: './notas-admin.html'
})
export class NotasAdmin implements OnInit {
  private cursoService = inject(CursoService);
  private asignacionService = inject(AsignacionService);

  readonly cursos = signal<Curso[]>([]);
  readonly asignaciones = signal<AsignacionCurso[]>([]);
  readonly cargando = signal(true);
  readonly mensajeError = signal('');

  /** Nombre del docente asignado a cada curso (si tiene). */
  readonly docentePorCurso = computed(() => {
    const docentes = new Map<number, string>();
    for (const a of this.asignaciones()) {
      if (a.estado) {
        docentes.set(a.curso.idCurso, `${a.docente.usuario.nombre} ${a.docente.usuario.apellido}`);
      }
    }
    return docentes;
  });

  ngOnInit(): void {
    forkJoin({ cursos: this.cursoService.listar(), asignaciones: this.asignacionService.listar() }).subscribe({
      next: ({ cursos, asignaciones }) => {
        this.cursos.set(cursos.filter(c => c.estado));
        this.asignaciones.set(asignaciones);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }
}
