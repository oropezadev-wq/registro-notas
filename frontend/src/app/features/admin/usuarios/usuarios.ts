import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { RolService } from '../../../core/services/rol.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { Rol, Usuario, UsuarioRequest } from '../../../core/models/usuario.model';
import { NombreRol } from '../../../core/models/sesion.model';
import { UsuarioValidators } from '../../../core/validators/usuario.validators';
import { EstadoTextoPipe } from '../../../shared/pipes/estado-texto.pipe';
import { FiltroUsuariosPipe } from '../../../shared/pipes/filtro-usuarios.pipe';
import { RolTextoPipe } from '../../../shared/pipes/rol-texto.pipe';
import { SoloNumerosDirective } from '../../../shared/directives/solo-numeros.directive';

const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü' ]+$/;

/**
 * Mantenimiento de usuarios del administrador: registrar, listar, editar y desactivar.
 * Según el rol elegido, el formulario pide además los datos del docente o del alumno.
 */
@Component({
  selector: 'app-usuarios',
  imports: [ReactiveFormsModule, RolTextoPipe, EstadoTextoPipe, FiltroUsuariosPipe, SoloNumerosDirective],
  templateUrl: './usuarios.html'
})
export class Usuarios implements OnInit {
  private fb = inject(FormBuilder);
  private usuarioService = inject(UsuarioService);
  private rolService = inject(RolService);
  private destroyRef = inject(DestroyRef);

  readonly dniSesion = inject(AuthService).sesion()?.dni;
  readonly usuarios = signal<Usuario[]>([]);
  readonly roles = signal<Rol[]>([]);
  readonly editando = signal<Usuario | null>(null);
  readonly rolSeleccionado = signal<NombreRol | null>(null);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly mensajeExito = signal('');
  readonly mensajeError = signal('');
  readonly filtroTexto = signal('');
  readonly filtroRol = signal('');

  readonly formulario = this.fb.group({
    dni: this.fb.nonNullable.control('', {
      validators: [Validators.required, Validators.pattern(/^\d{8}$/)],
      asyncValidators: [UsuarioValidators.dniDisponible(this.usuarioService)]
    }),
    nombre: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100),
      UsuarioValidators.sinSoloEspacios(), Validators.pattern(SOLO_LETRAS)]),
    apellido: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100),
      UsuarioValidators.sinSoloEspacios(), Validators.pattern(SOLO_LETRAS)]),
    email: this.fb.nonNullable.control('', {
      validators: [Validators.required, Validators.email, Validators.maxLength(150)],
      asyncValidators: [UsuarioValidators.emailDisponible(this.usuarioService, () => this.editando()?.email ?? null)]
    }),
    password: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(6)]),
    idRol: this.fb.control<number | null>(null, Validators.required),
    estado: this.fb.nonNullable.control(true),
    especialidad: this.fb.nonNullable.control('', [Validators.maxLength(150), UsuarioValidators.sinSoloEspacios()]),
    gradoAcademico: this.fb.nonNullable.control('', [Validators.maxLength(100), UsuarioValidators.sinSoloEspacios()]),
    telefono: this.fb.nonNullable.control('', Validators.pattern(/^\d{9}$/)),
    dniApoderado: this.fb.nonNullable.control('', Validators.pattern(/^\d{8}$/)),
    fechaNacimiento: this.fb.nonNullable.control('', UsuarioValidators.fechaPasada())
  });

  ngOnInit(): void {
    this.rolService.listar().subscribe({
      next: roles => this.roles.set(roles),
      error: (error: Error) => this.mensajeError.set(error.message)
    });
    this.cargarUsuarios();

    // Al cambiar el rol se muestran los campos de docente o de alumno.
    this.formulario.controls.idRol.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(idRol => {
        const rol = this.roles().find(r => r.idRol === Number(idRol));
        this.rolSeleccionado.set(rol?.nombreRol ?? null);
      });
  }

  cargarUsuarios(): void {
    this.cargando.set(true);
    this.usuarioService.listar().subscribe({
      next: lista => {
        this.usuarios.set(lista);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }

  guardar(): void {
    if (this.formulario.invalid || this.formulario.pending) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.limpiarMensajes();

    const datos = this.armarDatos();
    const usuario = this.editando();
    const peticion = usuario
      ? this.usuarioService.actualizar(usuario.idUsuario, datos)
      : this.usuarioService.crear(datos);

    peticion.subscribe({
      next: guardado => {
        this.mensajeExito.set(usuario
          ? `Se actualizó a ${guardado.nombre} ${guardado.apellido}.`
          : `Se registró a ${guardado.nombre} ${guardado.apellido}.`);
        this.guardando.set(false);
        this.nuevo();
        this.cargarUsuarios();
      },
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.guardando.set(false);
      }
    });
  }

  editar(usuario: Usuario): void {
    this.limpiarMensajes();
    this.editando.set(usuario);
    this.formulario.reset({
      dni: usuario.dni,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      email: usuario.email,
      password: '',
      idRol: usuario.idRol,
      estado: usuario.estado,
      especialidad: usuario.especialidad ?? '',
      gradoAcademico: usuario.gradoAcademico ?? '',
      telefono: usuario.telefono ?? '',
      dniApoderado: usuario.dniApoderado ?? '',
      fechaNacimiento: usuario.fechaNacimiento ?? ''
    });
    // El DNI y el rol no se cambian al editar; la contraseña es opcional.
    this.formulario.controls.dni.disable();
    this.formulario.controls.idRol.disable();
    // El administrador no puede desactivarse a sí mismo.
    if (usuario.dni === this.dniSesion) {
      this.formulario.controls.estado.disable();
    }
    this.formulario.controls.password.removeValidators(Validators.required);
    this.formulario.controls.password.updateValueAndValidity();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Deja el formulario listo para registrar un usuario nuevo. */
  nuevo(): void {
    this.editando.set(null);
    this.formulario.reset();
    this.formulario.controls.dni.enable();
    this.formulario.controls.idRol.enable();
    this.formulario.controls.estado.enable();
    this.formulario.controls.password.addValidators(Validators.required);
    this.formulario.controls.password.updateValueAndValidity();
  }

  desactivar(usuario: Usuario): void {
    const confirmado = confirm(`¿Desactivar a ${usuario.nombre} ${usuario.apellido}? ` +
      'Ya no podrá iniciar sesión, pero se conservan sus datos y notas.');
    if (!confirmado) {
      return;
    }
    this.limpiarMensajes();
    this.usuarioService.desactivar(usuario.idUsuario).subscribe({
      next: () => {
        this.mensajeExito.set(`Se desactivó a ${usuario.nombre} ${usuario.apellido}.`);
        this.cargarUsuarios();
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

  private armarDatos(): UsuarioRequest {
    const valor = this.formulario.getRawValue();
    const rol = this.rolSeleccionado();
    const esDocente = rol === 'DOCENTE';
    const esAlumno = rol === 'ALUMNO';
    return {
      dni: valor.dni,
      nombre: valor.nombre.trim(),
      apellido: valor.apellido.trim(),
      email: valor.email.trim(),
      password: valor.password ? valor.password : null,
      estado: valor.estado,
      idRol: Number(valor.idRol),
      especialidad: esDocente ? this.textoONulo(valor.especialidad) : null,
      gradoAcademico: esDocente ? this.textoONulo(valor.gradoAcademico) : null,
      telefono: esDocente || esAlumno ? this.textoONulo(valor.telefono) : null,
      dniApoderado: esAlumno ? this.textoONulo(valor.dniApoderado) : null,
      fechaNacimiento: esAlumno ? this.textoONulo(valor.fechaNacimiento) : null
    };
  }

  private textoONulo(texto: string): string | null {
    return texto && texto.trim() ? texto.trim() : null;
  }

  private limpiarMensajes(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
  }
}
