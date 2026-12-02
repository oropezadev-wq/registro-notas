import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { PortalService } from '../../../core/services/portal.service';
import { Curso } from '../../../core/models/curso.model';

/** Inicio del alumno: lista de los cursos de su sección. */
@Component({
  selector: 'app-inicio-alumno',
  imports: [RouterLink],
  templateUrl: './inicio-alumno.html'
})
export class InicioAlumno implements OnInit {
  private portalService = inject(PortalService);

  readonly nombre = inject(AuthService).sesion()?.nombre ?? '';
  readonly cursos = signal<Curso[]>([]);
  readonly cargando = signal(true);
  readonly mensajeError = signal('');

  ngOnInit(): void {
    this.portalService.cursosDelAlumno().subscribe({
      next: cursos => {
        this.cursos.set(cursos);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }
}
