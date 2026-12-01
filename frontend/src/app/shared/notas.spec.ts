import { describe, expect, it } from 'vitest';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PromedioPipe } from './pipes/promedio.pipe';
import { CondicionNotaPipe } from './pipes/condicion-nota.pipe';
import { ColorNotaDirective } from './directives/color-nota.directive';

describe('PromedioPipe', () => {
  const pipe = new PromedioPipe();

  it('calcula el promedio ponderado de la lista', () => {
    expect(pipe.transform([{ calificacion: 16, ponderacion: 50 }, { calificacion: 11, ponderacion: 50 }])).toBe(13.5);
  });

  it('con lista vacía o nula devuelve null', () => {
    expect(pipe.transform([])).toBeNull();
    expect(pipe.transform(null)).toBeNull();
  });
});

describe('CondicionNotaPipe', () => {
  const pipe = new CondicionNotaPipe();

  it('muestra la condición en texto', () => {
    expect(pipe.transform(15)).toBe('Aprobado');
    expect(pipe.transform(8)).toBe('Desaprobado');
    expect(pipe.transform(null)).toBe('Sin notas');
  });
});

@Component({
  imports: [ColorNotaDirective],
  template: `<span [appColorNota]="nota()">{{ nota() }}</span>`
})
class PruebaColor {
  readonly nota = signal<number | null>(null);
}

describe('ColorNotaDirective', () => {
  function crear(nota: number | null): HTMLElement {
    const fixture = TestBed.createComponent(PruebaColor);
    fixture.componentInstance.nota.set(nota);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('span');
  }

  it('pinta de azul una nota aprobatoria', () => {
    const span = crear(14);
    expect(span.classList).toContain('text-primary');
    expect(span.classList).not.toContain('text-danger');
  });

  it('pinta de rojo una nota desaprobatoria', () => {
    const span = crear(9);
    expect(span.classList).toContain('text-danger');
  });

  it('sin nota no agrega color', () => {
    const span = crear(null);
    expect(span.classList).not.toContain('text-primary');
    expect(span.classList).not.toContain('text-danger');
  });
});
