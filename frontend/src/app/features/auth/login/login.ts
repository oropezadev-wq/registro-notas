import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SoloNumerosDirective } from '../../../shared/directives/solo-numeros.directive';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, SoloNumerosDirective],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  readonly sesionExpirada = inject(ActivatedRoute).snapshot.queryParamMap.get('motivo') === 'expirada';
  readonly mensajeError = signal('');
  readonly cargando = signal(false);

  readonly formulario = this.fb.nonNullable.group({
    dni: ['', [Validators.required, Validators.pattern(/^\d{8}$/)]],
    contrasena: ['', [Validators.required, Validators.minLength(6)]]
  });

  ingresar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.cargando.set(true);
    this.mensajeError.set('');

    this.authService.login(this.formulario.getRawValue()).subscribe({
      next: () => this.router.navigateByUrl(this.authService.rutaInicio()),
      error: (error: Error) => {
        this.mensajeError.set(error.message);
        this.cargando.set(false);
      }
    });
  }

  campoInvalido(nombre: 'dni' | 'contrasena'): boolean {
    const campo = this.formulario.controls[nombre];
    return campo.invalid && campo.touched;
  }
}
