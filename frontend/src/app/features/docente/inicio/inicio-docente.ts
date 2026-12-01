import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { PortalService } from '../../../core/services/portal.service';
import { Curso } from '../../../core/models/curso.model';

/** Inicio del docente: lista de los cursos que tiene asignados. */
@Component({
  selector: 'app-inicio-docente',
  imports: [RouterLink],
  templateUrl: './inicio-docente.html'
})
export class InicioDocente implements OnInit {
  private portalService = inject(PortalService);

  readonly nombre = inject(AuthService).sesion()?.nombre ?? '';
  readonly cursos = signal<Curso[]>([]);
  readonly cargando = signal(true);
  readonly mensajeError = signal('');

  ngOnInit(): void {
    this.portalService.cursosDelDocente().subscribe({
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
