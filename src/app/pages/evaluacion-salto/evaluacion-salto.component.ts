import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { leerError } from '../../core/api-error';
import { SaltoResponse } from '../../core/models/evaluacion.model';
import { TrabajadorResponse } from '../../core/models/trabajador.model';
import { EvaluacionService } from '../../core/services/evaluacion.service';
import { TrabajadorService } from '../../core/services/trabajador.service';

type Campo = 'trabajadorId' | 'pesoKg' | 'alcancePieCm' | 'alcanceSaltoCm';

@Component({
  selector: 'app-evaluacion-salto',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="card">
      <h1>Evaluacion de salto vertical</h1>

      @if (errorGlobal()) {
        <div class="alert error">{{ errorGlobal() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        <div class="grid">
          <label>Trabajador
            <select formControlName="trabajadorId">
              <option [ngValue]="null">-- Selecciona --</option>
              @for (t of trabajadores(); track t.id) {
                <option [ngValue]="t.id">{{ t.dni }} - {{ t.nombres }} {{ t.apellidos }}</option>
              }
            </select>
            @if (error('trabajadorId'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>Peso (kg)
            <input type="number" formControlName="pesoKg" step="0.01" />
            @if (error('pesoKg'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>Alcance de pie (cm)
            <input type="number" formControlName="alcancePieCm" step="0.1" />
            @if (error('alcancePieCm'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>Alcance en salto (cm)
            <input type="number" formControlName="alcanceSaltoCm" step="0.1" />
            @if (error('alcanceSaltoCm'); as e) { <small class="error">{{ e }}</small> }
          </label>
        </div>

        <div class="acciones">
          <button type="submit" [disabled]="enviando()">
            {{ enviando() ? 'Calculando...' : 'Calcular y guardar' }}
          </button>
          <button type="button" class="secundario" (click)="limpiar()">Limpiar</button>
        </div>
      </form>
    </section>

    @if (resultado(); as r) {
      <section class="card">
        <h2>Resultado</h2>
        <p>{{ r.trabajador }} (DNI {{ r.dni }}) - {{ r.fechaEvaluacion | date: 'dd/MM/yyyy HH:mm' }}</p>
        <div class="indicadores">
          <div><span>Peso</span><b>{{ r.pesoKg }} kg</b></div>
          <div><span>Alcance de pie</span><b>{{ r.alcancePieCm }} cm</b></div>
          <div><span>Alcance en salto</span><b>{{ r.alcanceSaltoCm }} cm</b></div>
          <div><span>Altura del salto</span><b>{{ r.alturaSaltoCm }} cm</b></div>
          <div class="destacado"><span>Potencia pico</span><b>{{ r.indicadorRendimientoW }} W</b></div>
        </div>
        <p class="nota">
          Indicador de rendimiento: potencia pico (formula de Sayers). El resultado quedo guardado
          y el sistema lo envia al correo registrado del trabajador, registrando el estado del envio.
        </p>
      </section>
    }
  `
})
export class EvaluacionSaltoComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly trabajadorService = inject(TrabajadorService);
  private readonly evaluacionService = inject(EvaluacionService);

  readonly form = this.fb.group({
    trabajadorId: this.fb.control<number | null>(null, Validators.required),
    pesoKg: this.fb.control<number | null>(null,
      [Validators.required, Validators.min(20), Validators.max(300)]),
    alcancePieCm: this.fb.control<number | null>(null,
      [Validators.required, Validators.min(100), Validators.max(350)]),
    alcanceSaltoCm: this.fb.control<number | null>(null,
      [Validators.required, Validators.min(100), Validators.max(350)])
  });

  readonly trabajadores = signal<TrabajadorResponse[]>([]);
  readonly resultado = signal<SaltoResponse | null>(null);
  readonly enviando = signal(false);
  readonly errorGlobal = signal<string | null>(null);
  readonly erroresServidor = signal<Record<string, string>>({});

  ngOnInit(): void {
    this.trabajadorService.listar().subscribe({
      next: (lista) => this.trabajadores.set(lista),
      error: (e: HttpErrorResponse) => this.errorGlobal.set(leerError(e).global)
    });
  }

  guardar(): void {
    this.errorGlobal.set(null);
    this.erroresServidor.set({});
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    if (v.alcanceSaltoCm! < v.alcancePieCm!) {
      this.errorGlobal.set('El alcance en salto no puede ser menor al alcance de pie.');
      return;
    }

    this.enviando.set(true);
    this.evaluacionService
      .registrarSalto({
        trabajadorId: v.trabajadorId!,
        pesoKg: v.pesoKg!,
        alcancePieCm: v.alcancePieCm!,
        alcanceSaltoCm: v.alcanceSaltoCm!
      })
      .subscribe({
        next: (r) => {
          this.enviando.set(false);
          this.resultado.set(r);
          this.form.reset();
        },
        error: (e: HttpErrorResponse) => {
          this.enviando.set(false);
          const err = leerError(e);
          this.errorGlobal.set(err.global);
          this.erroresServidor.set(err.campos);
        }
      });
  }

  limpiar(): void {
    this.form.reset();
    this.resultado.set(null);
    this.errorGlobal.set(null);
    this.erroresServidor.set({});
  }

  error(campo: Campo): string | null {
    const servidor = this.erroresServidor()[campo];
    if (servidor) return servidor;

    const control = this.form.controls[campo];
    if (!control.touched || !control.errors) return null;
    if (control.errors['required']) return 'Campo obligatorio';
    if (control.errors['min']) return `Valor minimo: ${control.errors['min'].min}`;
    if (control.errors['max']) return `Valor maximo: ${control.errors['max'].max}`;
    return 'Valor invalido';
  }
}