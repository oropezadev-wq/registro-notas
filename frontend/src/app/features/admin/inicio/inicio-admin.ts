import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { Usuario } from '../../../core/models/usuario.model';

/** Inicio del administrador: resumen de usuarios y accesos a los mantenimientos. */
@Component({
  selector: 'app-inicio-admin',
  imports: [RouterLink],
  templateUrl: './inicio-admin.html'
})
export class InicioAdmin implements OnInit {
  private usuarioService = inject(UsuarioService);

  readonly nombre = inject(AuthService).sesion()?.nombre ?? '';
  readonly usuarios = signal<Usuario[]>([]);
  readonly mensajeError = signal('');

  readonly totalActivos = computed(() => this.usuarios().filter(u => u.estado).length);
  readonly totalDocentes = computed(() => this.usuarios().filter(u => u.nombreRol === 'DOCENTE').length);
  readonly totalAlumnos = computed(() => this.usuarios().filter(u => u.nombreRol === 'ALUMNO').length);

  ngOnInit(): void {
    this.usuarioService.listar().subscribe({
      next: lista => this.usuarios.set(lista),
      error: (error: Error) => this.mensajeError.set(error.message)
    });
  }
}
