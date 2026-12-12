import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { leerError } from '../../core/api-error';
import {
  ArchivoDescargado,
  ComparacionResponse,
  IndicadoresResponse
} from '../../core/models/dashboard.model';
import { TipoEvaluacion } from '../../core/models/historial.model';
import { DashboardService } from '../../core/services/dashboard.service';
import { TrabajadorService } from '../../core/services/trabajador.service';
import { BarraGrafico, GraficoBarrasComponent } from '../../shared/grafico-barras.component';

@Component({
  selector: 'app-dashboard',
  imports: [ReactiveFormsModule, DatePipe, GraficoBarrasComponent],
  template: `
    <section class="card">
      <h1>Dashboard grupal</h1>

      @if (mensajeOk()) {
        <div class="alert ok">{{ mensajeOk() }}</div>
      }
      @if (errorGlobal()) {
        <div class="alert error">{{ errorGlobal() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="consultar()" novalidate>
        <div class="grid">
          <label>Empresa
            <select formControlName="empresa">
              <option value="">Todas</option>
              @for (e of empresas(); track e) {
                <option [value]="e">{{ e }}</option>
              }
            </select>
          </label>

          <label>Desde
            <input type="date" formControlName="desde" />
          </label>

          <label>Hasta
            <input type="date" formControlName="hasta" />
          </label>

          <label>Tipo de evaluacion (comparacion)
            <select formControlName="tipo">
              <option value="IMC">IMC</option>
              <option value="SALTO">Salto vertical</option>
            </select>
          </label>
        </div>

        <div class="acciones">
          <button type="submit" [disabled]="cargando()">
            {{ cargando() ? 'Consultando...' : 'Consultar' }}
          </button>
          <button type="button" class="secundario" (click)="limpiar()">Limpiar</button>
          <button type="button" class="secundario" [disabled]="exportando()" (click)="exportar('pdf')">
            Exportar PDF
          </button>
          <button type="button" class="secundario" [disabled]="exportando()" (click)="exportar('excel')">
            Exportar Excel
          </button>
        </div>
      </form>
    </section>

    @if (indicadores(); as i) {
      <section class="card">
        <h2>Indicadores - {{ i.empresa }}</h2>

        <div class="indicadores">
          <div class="destacado"><span>Trabajadores evaluados</span><b>{{ i.trabajadoresEvaluados }}</b></div>
          <div><span>Promedio de IMC</span><b>{{ valor(i.promedioImc) }}</b></div>
          <div><span>Promedio de salto</span><b>{{ valor(i.promedioAlturaSaltoCm, ' cm') }}</b></div>
          <div><span>Promedio de potencia</span><b>{{ valor(i.promedioPotenciaW, ' W') }}</b></div>
        </div>

        <app-grafico-barras
          titulo="Distribucion de clasificaciones del IMC"
          [barras]="barras()" />

        <p class="nota">
          Los indicadores usan la ultima evaluacion de cada trabajador dentro del rango de fechas elegido.
        </p>
      </section>
    }

    @if (comparacion(); as c) {
      <section class="card">
        <h2>
          Comparacion - {{ c.empresa }} ({{ c.totalTrabajadores }}
          {{ c.totalTrabajadores === 1 ? 'trabajador' : 'trabajadores' }})
        </h2>

        <div class="acciones" style="margin: 0 0 12px">
          <button type="button" class="sm secundario" (click)="cambiarOrden()">
            Orden: {{ orden() === 'desc' ? 'mayor a menor' : 'menor a mayor' }}
          </button>
        </div>

        <div class="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Trabajador</th>
                <th>DNI</th>
                <th>Ultima evaluacion</th>
                <th>{{ c.tipo === 'IMC' ? 'IMC' : 'Altura de salto (cm)' }}</th>
                <th>{{ c.tipo === 'IMC' ? 'Clasificacion' : 'Potencia' }}</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              @for (f of c.items; track f.dni) {
                <tr [class.fila-riesgo]="f.riesgo">
                  <td>{{ f.trabajador }}</td>
                  <td>{{ f.dni }}</td>
                  <td>{{ f.fecha | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td>{{ f.valor }}</td>
                  <td>{{ f.detalle }}</td>
                  <td>
                    @if (f.riesgo) { <span class="tag riesgo">Riesgo</span> }
                    @else { <span class="tag">Sin alerta</span> }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="vacio">Esta empresa no tiene evaluaciones de este tipo</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (c.tipo === 'IMC') {
          <p class="nota">Riesgo: bajo peso u obesidad de cualquier grado.</p>
        }
      </section>
    } @else if (consultado() && !form.controls.empresa.value) {
      <section class="card">
        <p class="nota">Elige una empresa y pulsa Consultar para ver la comparacion entre sus trabajadores.</p>
      </section>
    }
  `
})
export class DashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(DashboardService);
  private readonly trabajadores = inject(TrabajadorService);

  readonly form = this.fb.group({
    empresa: [''],
    desde: [''],
    hasta: [''],
    tipo: this.fb.control<TipoEvaluacion>('IMC')
  });

  readonly empresas = signal<string[]>([]);
  readonly indicadores = signal<IndicadoresResponse | null>(null);
  readonly comparacion = signal<ComparacionResponse | null>(null);
  readonly orden = signal<'asc' | 'desc'>('desc');
  readonly consultado = signal(false);
  readonly cargando = signal(false);
  readonly exportando = signal(false);
  readonly mensajeOk = signal<string | null>(null);
  readonly errorGlobal = signal<string | null>(null);

  readonly barras = computed<BarraGrafico[]>(() =>
    (this.indicadores()?.distribucionImc ?? []).map((c) => ({
      etiqueta: c.clasificacion,
      valor: c.cantidad,
      porcentaje: c.porcentaje
    }))
  );

  ngOnInit(): void {
    this.trabajadores.empresas().subscribe({
      next: (lista) => this.empresas.set(lista),
      error: () => this.empresas.set([])
    });
    this.consultar();
  }

  consultar(): void {
    this.mensajeOk.set(null);
    this.errorGlobal.set(null);
    if (!this.fechasValidas()) return;

    const { empresa, desde, hasta, tipo } = this.form.getRawValue();

    this.cargando.set(true);
    forkJoin({
      ind: this.service.indicadores(empresa, desde, hasta),
      cmp: empresa ? this.service.comparar(empresa, tipo, this.orden()) : of(null)
    }).subscribe({
      next: ({ ind, cmp }) => {
        this.indicadores.set(ind);
        this.comparacion.set(cmp);
        this.consultado.set(true);
        this.cargando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.errorGlobal.set(leerError(e).global);
      }
    });
  }

  cambiarOrden(): void {
    const empresa = this.form.controls.empresa.value;
    if (!empresa) return;
    this.orden.set(this.orden() === 'desc' ? 'asc' : 'desc');

    this.service.comparar(empresa, this.form.controls.tipo.value, this.orden()).subscribe({
      next: (c) => this.comparacion.set(c),
      error: (e: HttpErrorResponse) => this.errorGlobal.set(leerError(e).global)
    });
  }

  limpiar(): void {
    this.form.reset();
    this.orden.set('desc');
    this.mensajeOk.set(null);
    this.consultar();
  }

  exportar(formato: 'pdf' | 'excel'): void {
    this.mensajeOk.set(null);
    this.errorGlobal.set(null);
    if (!this.fechasValidas()) return;

    const { empresa, desde, hasta } = this.form.getRawValue();
    this.exportando.set(true);
    this.service.descargarReporte(empresa, desde, hasta, formato).subscribe({
      next: (archivo) => {
        this.exportando.set(false);
        this.guardarArchivo(archivo);
        this.mensajeOk.set(`Reporte generado: ${archivo.nombre}`);
      },
      error: (e: HttpErrorResponse) => {
        this.exportando.set(false);
        this.errorGlobal.set(leerError(e).global);
      }
    });
  }

  valor(n: number | null, unidad = ''): string {
    return n === null ? '-' : `${n}${unidad}`;
  }

  private fechasValidas(): boolean {
    const { desde, hasta } = this.form.getRawValue();
    if (desde && hasta && desde > hasta) {
      this.errorGlobal.set('La fecha desde no puede ser posterior a la fecha hasta.');
      return false;
    }
    return true;
  }

  private guardarArchivo(archivo: ArchivoDescargado): void {
    const url = URL.createObjectURL(archivo.blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = archivo.nombre;
    enlace.click();
    URL.revokeObjectURL(url);
  }
}