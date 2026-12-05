import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { RolService } from '../../../core/services/rol.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { Rol, Usuario } from '../../../core/models/usuario.model';
import { UsuarioValidators } from '../../../core/validators/usuario.validators';
import { RolTextoPipe } from '../../../shared/pipes/rol-texto.pipe';
import { Mensajes } from '../../../shared/components/mensajes';

/**
 * Roles del sistema: lista con la cantidad de usuarios de cada rol y edición de la descripción.
 * El nombre no se cambia porque los guards y la API dan los permisos según ese nombre.
 */
@Component({
  selector: 'app-roles',
  imports: [ReactiveFormsModule, RolTextoPipe, Mensajes],
  templateUrl: './roles.html'
})
export class Roles implements OnInit {
  private fb = inject(FormBuilder);
  private rolService = inject(RolService);
  private usuarioService = inject(UsuarioService);

  readonly roles = signal<Rol[]>([]);
  readonly usuarios = signal<Usuario[]>([]);
  readonly editando = signal<Rol | null>(null);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mensajeExito = signal('');
  readonly mensajeError = signal('');

  /** Usuarios activos por rol. */
  readonly usuariosPorRol = computed(() => {
    const conteo = new Map<number, number>();
    for (const u of this.usuarios()) {
      if (u.estado) {
        conteo.set(u.idRol, (conteo.get(u.idRol) ?? 0) + 1);
      }
    }
    return conteo;
  });

  readonly formulario = this.fb.nonNullable.group({
    descripcion: ['', [Validators.required, Validators.maxLength(200), UsuarioValidators.sinSoloEspacios()]]
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({ roles: this.rolService.listar(), usuarios: this.usuarioService.listar() }).subscribe({
      next: ({ roles, usuarios }) => {
        this.roles.set(roles);
        this.usuarios.set(usuarios);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }

  editar(rol: Rol): void {
    this.limpiarMensajes();
    this.editando.set(rol);
    this.formulario.reset({ descripcion: rol.descripcion ?? '' });
  }

  cancelar(): void {
    this.editando.set(null);
    this.formulario.reset();
  }

  guardar(): void {
    const rol = this.editando();
    if (!rol) {
      return;
    }
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.limpiarMensajes();
    const datos = { nombreRol: rol.nombreRol, descripcion: this.formulario.getRawValue().descripcion.trim() };
    this.rolService.actualizar(rol.idRol, datos).subscribe({
      next: () => {
        this.mensajeExito.set(`Se actualizó la descripción del rol ${rol.nombreRol}.`);
        this.guardando.set(false);
        this.cancelar();
        this.cargar();
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.guardando.set(false);
      }
    });
  }

  invalido(): boolean {
    const control = this.formulario.controls.descripcion;
    return control.invalid && control.touched;
  }

  private limpiarMensajes(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
  }
}
