import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { leerError } from '../../core/api-error';
import { EvolucionResponse } from '../../core/models/evolucion.model';
import { EvolucionService } from '../../core/services/evolucion.service';
import {
  GraficoLineaComponent,
  PuntoGrafico,
  Referencia
} from '../../shared/grafico-linea.component';

function formatoFecha(fecha: string): string {
  return new Date(fecha).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit'
  });
}

@Component({
  selector: 'app-evolucion',
  imports: [ReactiveFormsModule, GraficoLineaComponent],
  template: `
    <section class="card">
      <h1>Evolucion individual</h1>

      @if (errorGlobal()) {
        <div class="alert error">{{ errorGlobal() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="consultar()" novalidate>
        <div class="grid">
          <label>DNI del trabajador
            <input formControlName="dni" maxlength="8" inputmode="numeric" />
            @if (form.controls.dni.touched && form.controls.dni.invalid) {
              <small class="error">Ingresa un DNI de 8 digitos</small>
            }
          </label>

          <label>Desde
            <input type="date" formControlName="desde" />
          </label>

          <label>Hasta
            <input type="date" formControlName="hasta" />
          </label>
        </div>

        <div class="acciones">
          <button type="submit" [disabled]="cargando()">
            {{ cargando() ? 'Consultando...' : 'Consultar' }}
          </button>
          <button type="button" class="secundario" (click)="limpiar()">Limpiar</button>
        </div>
      </form>
    </section>

    @if (datos(); as d) {
      <section class="card">
        <h2>{{ d.trabajador }} (DNI {{ d.dni }}) - {{ d.empresa }}</h2>

        <div class="indicadores">
          @if (resumenImc(); as r) {
            <div class="destacado"><span>IMC actual</span><b>{{ r.actual }}</b></div>
            <div><span>Clasificacion</span><b>{{ r.clasificacion }}</b></div>
            <div><span>Variacion del IMC</span><b>{{ signo(r.variacion) }}{{ r.variacion }}</b></div>
          }
          @if (resumenSalto(); as s) {
            <div class="destacado"><span>Salto actual</span><b>{{ s.actual }} cm</b></div>
            <div><span>Variacion del salto</span><b>{{ signo(s.variacion) }}{{ s.variacion }} cm</b></div>
          }
        </div>

        <app-grafico-linea
          titulo="Evolucion del IMC"
          unidad="kg/m2"
          [puntos]="puntosImc()"
          [referencias]="referenciasImc" />

        <app-grafico-linea
          titulo="Evolucion de la altura del salto"
          unidad="cm"
          [puntos]="puntosSalto()" />
      </section>
    }
  `
})
export class EvolucionComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(EvolucionService);

  readonly form = this.fb.group({
    dni: ['', [Validators.required, Validators.pattern(/^\d{8}$/)]],
    desde: [''],
    hasta: ['']
  });

  readonly datos = signal<EvolucionResponse | null>(null);
  readonly cargando = signal(false);
  readonly errorGlobal = signal<string | null>(null);

  readonly referenciasImc: Referencia[] = [
    { valor: 18.5, etiqueta: '18.5 Bajo peso' },
    { valor: 25, etiqueta: '25 Sobrepeso' },
    { valor: 30, etiqueta: '30 Obesidad' }
  ];

  readonly puntosImc = computed<PuntoGrafico[]>(() =>
    (this.datos()?.imc ?? []).map((p) => ({
      etiqueta: formatoFecha(p.fecha),
      valor: p.imc,
      detalle: `${formatoFecha(p.fecha)}: IMC ${p.imc} (${p.clasificacion})`
    }))
  );

  readonly puntosSalto = computed<PuntoGrafico[]>(() =>
    (this.datos()?.salto ?? []).map((p) => ({
      etiqueta: formatoFecha(p.fecha),
      valor: p.alturaSaltoCm,
      detalle: `${formatoFecha(p.fecha)}: ${p.alturaSaltoCm} cm (${p.indicadorRendimientoW} W)`
    }))
  );

  readonly resumenImc = computed(() => {
    const lista = this.datos()?.imc ?? [];
    if (lista.length === 0) return null;
    const primero = lista[0];
    const ultimo = lista[lista.length - 1];
    return {
      actual: ultimo.imc,
      clasificacion: ultimo.clasificacion,
      variacion: Number((ultimo.imc - primero.imc).toFixed(2))
    };
  });

  readonly resumenSalto = computed(() => {
    const lista = this.datos()?.salto ?? [];
    if (lista.length === 0) return null;
    const primero = lista[0];
    const ultimo = lista[lista.length - 1];
    return {
      actual: ultimo.alturaSaltoCm,
      variacion: Number((ultimo.alturaSaltoCm - primero.alturaSaltoCm).toFixed(1))
    };
  });

  consultar(): void {
    this.errorGlobal.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { dni, desde, hasta } = this.form.getRawValue();
    if (desde && hasta && desde > hasta) {
      this.errorGlobal.set('La fecha desde no puede ser posterior a la fecha hasta.');
      return;
    }

    this.cargando.set(true);
    this.service.consultar(dni, desde, hasta).subscribe({
      next: (r) => {
        this.datos.set(r);
        this.cargando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.datos.set(null);
        this.errorGlobal.set(leerError(e).global);
      }
    });
  }

  limpiar(): void {
    this.form.reset();
    this.datos.set(null);
    this.errorGlobal.set(null);
  }

  signo(n: number): string {
    return n > 0 ? '+' : '';
  }
}