import { beforeEach, describe, expect, it } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { Sesion } from '../models/sesion.model';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';
import { loginGuard } from './login.guard';

/** Crea un JWT de prueba (sin firma válida) con la fecha de vencimiento indicada. */
function tokenQueVenceEn(milisegundos: number): string {
  const exp = Math.floor((Date.now() + milisegundos) / 1000);
  return `cabecera.${btoa(JSON.stringify({ sub: '12345678', exp }))}.firma`;
}

describe('Guards', () => {
  let authService: AuthService;
  const estado = {} as RouterStateSnapshot;

  function rutaConRoles(roles: string[]): ActivatedRouteSnapshot {
    return { data: { roles } } as unknown as ActivatedRouteSnapshot;
  }

  function iniciarSesion(rol: Sesion['rol'], venceEn = 60_000): void {
    const token = tokenQueVenceEn(venceEn);
    authService.sesion.set({ token, dni: '12345678', nombre: 'Prueba', rol, expiraEn: Date.now() + venceEn });
  }

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }]), provideHttpClient()] });
    authService = TestBed.inject(AuthService);
  });

  it('authGuard deja pasar con sesión vigente', () => {
    iniciarSesion('ADMIN');
    const resultado = TestBed.runInInjectionContext(() => authGuard(rutaConRoles([]), estado));
    expect(resultado).toBe(true);
  });

  it('authGuard manda al login si no hay sesión', () => {
    const resultado = TestBed.runInInjectionContext(() => authGuard(rutaConRoles([]), estado));
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/login');
  });

  it('authGuard bloquea si el token ya venció', () => {
    iniciarSesion('ADMIN', -1000);
    const resultado = TestBed.runInInjectionContext(() => authGuard(rutaConRoles([]), estado));
    expect(resultado).toBe(false);
    expect(authService.sesion()).toBeNull();
  });

  it('roleGuard deja pasar al rol permitido', () => {
    iniciarSesion('ADMIN');
    const resultado = TestBed.runInInjectionContext(() => roleGuard(rutaConRoles(['ADMIN']), estado));
    expect(resultado).toBe(true);
  });

  it('roleGuard manda a acceso denegado a otro rol', () => {
    iniciarSesion('ALUMNO');
    const resultado = TestBed.runInInjectionContext(() => roleGuard(rutaConRoles(['ADMIN']), estado));
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/acceso-denegado');
  });

  it('loginGuard lleva al inicio del rol si ya hay sesión', () => {
    iniciarSesion('DOCENTE');
    const resultado = TestBed.runInInjectionContext(() => loginGuard(rutaConRoles([]), estado));
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/docente');
  });

  it('AuthService lee el vencimiento que viene dentro del JWT', () => {
    const token = tokenQueVenceEn(60_000);
    const vence = authService.leerVencimiento(token);
    expect(vence).not.toBeNull();
    expect(Math.abs((vence as number) - (Date.now() + 60_000))).toBeLessThan(2000);
  });
});
