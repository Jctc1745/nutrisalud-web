import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { leerError } from '../../core/api-error';
import { HistorialItem, TipoEvaluacion } from '../../core/models/historial.model';
import { HistorialService } from '../../core/services/historial.service';

@Component({
  selector: 'app-historial',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="card">
      <h1>Historial de evaluaciones</h1>

      @if (errorGlobal()) {
        <div class="alert error">{{ errorGlobal() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="buscar()" novalidate>
        <div class="grid">
          <label>DNI
            <input formControlName="dni" maxlength="8" inputmode="numeric" placeholder="Todos" />
            @if (form.controls.dni.touched && form.controls.dni.invalid) {
              <small class="error">El DNI debe tener 8 digitos</small>
            }
          </label>

          <label>Tipo de evaluacion
            <select formControlName="tipo">
              <option value="">Todas</option>
              <option value="IMC">IMC</option>
              <option value="SALTO">Salto vertical</option>
            </select>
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
            {{ cargando() ? 'Buscando...' : 'Buscar' }}
          </button>
          <button type="button" class="secundario" (click)="limpiar()">Limpiar filtros</button>
        </div>
      </form>
    </section>

    <section class="card">
      <h2>Resultados ({{ resultados().length }})</h2>
      <div class="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Fecha</th><th>DNI</th><th>Trabajador</th><th>Empresa</th><th>Tipo</th>
              <th>IMC</th><th>Clasificacion</th><th>Altura salto (cm)</th><th>Potencia (W)</th>
            </tr>
          </thead>
          <tbody>
            @for (i of resultados(); track i.tipo + '-' + i.evaluacionId) {
              <tr>
                <td>{{ i.fecha | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ i.dni }}</td>
                <td>{{ i.trabajador }}</td>
                <td>{{ i.empresa }}</td>
                <td>
                  <span class="tag" [class.salto]="i.tipo === 'SALTO'">
                    {{ i.tipo === 'IMC' ? 'IMC' : 'Salto vertical' }}
                  </span>
                </td>
                <td>{{ i.imc ?? '-' }}</td>
                <td>{{ i.clasificacion ?? '-' }}</td>
                <td>{{ i.alturaSaltoCm ?? '-' }}</td>
                <td>{{ i.indicadorRendimientoW ?? '-' }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="9" class="vacio">
                  {{ cargando() ? 'Cargando...' : 'No se encontraron evaluaciones con los filtros indicados' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `
})
export class HistorialComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(HistorialService);

  readonly form = this.fb.group({
    dni: ['', Validators.pattern(/^(\d{8})?$/)],
    tipo: this.fb.control<TipoEvaluacion | ''>(''),
    desde: [''],
    hasta: ['']
  });

  readonly resultados = signal<HistorialItem[]>([]);
  readonly cargando = signal(false);
  readonly errorGlobal = signal<string | null>(null);

  ngOnInit(): void {
    this.buscar();
  }

  buscar(): void {
    this.errorGlobal.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const filtros = this.form.getRawValue();
    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
      this.errorGlobal.set('La fecha desde no puede ser posterior a la fecha hasta.');
      return;
    }

    this.cargando.set(true);
    this.service.consultar(filtros).subscribe({
      next: (lista) => {
        this.resultados.set(lista);
        this.cargando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.resultados.set([]);
        this.errorGlobal.set(leerError(e).global);
      }
    });
  }

  limpiar(): void {
    this.form.reset();
    this.buscar();
  }
}