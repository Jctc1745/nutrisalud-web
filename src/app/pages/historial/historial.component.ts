import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { leerError } from '../../core/api-error';
import { HistorialItem, TipoEvaluacion } from '../../core/models/historial.model';
import { AuthService } from '../../core/services/auth.service';
import { EvaluacionService } from '../../core/services/evaluacion.service';
import { HistorialService } from '../../core/services/historial.service';
import { TrabajadorService } from '../../core/services/trabajador.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-historial',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="card">
      <h1>Historial de evaluaciones</h1>

      @if (mensajeOk()) {
        <div class="alert ok">{{ mensajeOk() }}</div>
      }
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

          <label>Empresa
            <select formControlName="empresa">
              <option value="">Todas</option>
              @for (e of empresas(); track e) {
                <option [value]="e">{{ e }}</option>
              }
            </select>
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

    @if (corrigiendo(); as item) {
      <section class="card">
        <h2>Corregir evaluacion de {{ item.tipo === 'IMC' ? 'IMC' : 'salto vertical' }}</h2>
        <p class="nota">{{ item.trabajador }} (DNI {{ item.dni }}). Ingresa los datos correctos.</p>

        @if (item.tipo === 'IMC') {
          <form [formGroup]="formImc" (ngSubmit)="guardarCorreccion()" novalidate>
            <div class="grid">
              <label>Peso (kg)
                <input type="number" formControlName="pesoKg" step="0.01" />
                @if (formImc.controls.pesoKg.touched && formImc.controls.pesoKg.invalid) {
                  <small class="error">Peso entre 20 y 300 kg</small>
                }
              </label>
              <label>Talla (m)
                <input type="number" formControlName="tallaM" step="0.01" />
                @if (formImc.controls.tallaM.touched && formImc.controls.tallaM.invalid) {
                  <small class="error">Talla entre 0.50 y 2.50 m</small>
                }
              </label>
            </div>
            <div class="acciones">
              <button type="submit" [disabled]="enviando()">Guardar correccion</button>
              <button type="button" class="secundario" (click)="cancelarCorreccion()">Cancelar</button>
            </div>
          </form>
        } @else {
          <form [formGroup]="formSalto" (ngSubmit)="guardarCorreccion()" novalidate>
            <div class="grid">
              <label>Peso (kg)
                <input type="number" formControlName="pesoKg" step="0.01" />
                @if (formSalto.controls.pesoKg.touched && formSalto.controls.pesoKg.invalid) {
                  <small class="error">Peso entre 20 y 300 kg</small>
                }
              </label>
              <label>Alcance de pie (cm)
                <input type="number" formControlName="alcancePieCm" step="0.1" />
                @if (formSalto.controls.alcancePieCm.touched && formSalto.controls.alcancePieCm.invalid) {
                  <small class="error">Alcance entre 100 y 350 cm</small>
                }
              </label>
              <label>Alcance en salto (cm)
                <input type="number" formControlName="alcanceSaltoCm" step="0.1" />
                @if (formSalto.controls.alcanceSaltoCm.touched && formSalto.controls.alcanceSaltoCm.invalid) {
                  <small class="error">Alcance entre 100 y 350 cm</small>
                }
              </label>
            </div>
            <div class="acciones">
              <button type="submit" [disabled]="enviando()">Guardar correccion</button>
              <button type="button" class="secundario" (click)="cancelarCorreccion()">Cancelar</button>
            </div>
          </form>
        }
      </section>
    }

    <section class="card">
      <h2>Resultados ({{ resultados().length }})</h2>
      <div class="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Fecha</th><th>DNI</th><th>Trabajador</th><th>Empresa</th><th>Tipo</th>
              <th>IMC</th><th>Clasificacion</th><th>Altura salto (cm)</th><th>Potencia (W)</th>
              @if (puedeEditar()) { <th>Acciones</th> }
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
                @if (puedeEditar()) {
                  <td>
                    <div class="acciones-fila">
                      <button type="button" class="sm" (click)="corregir(i)">Corregir</button>
                                            <button type="button" class="sm" [disabled]="reenviando()"
                              (click)="reenviar(i)">Reenviar correo</button>
                      <button type="button" class="sm peligro" (click)="anular(i)">Anular</button>
                    </div>
                  </td>
                }
              </tr>
            } @empty {
              <tr>
                <td [attr.colspan]="puedeEditar() ? 10 : 9" class="vacio">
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
  private readonly evaluaciones = inject(EvaluacionService);
  private readonly trabajadores = inject(TrabajadorService);
  private readonly auth = inject(AuthService);

  readonly form = this.fb.group({
    dni: ['', Validators.pattern(/^(\d{8})?$/)],
    empresa: [''],
    tipo: this.fb.control<TipoEvaluacion | ''>(''),
    desde: [''],
    hasta: ['']
  });

  readonly formImc = this.fb.group({
    pesoKg: this.fb.control<number | null>(null,
      [Validators.required, Validators.min(20), Validators.max(300)]),
    tallaM: this.fb.control<number | null>(null,
      [Validators.required, Validators.min(0.5), Validators.max(2.5)])
  });

  readonly formSalto = this.fb.group({
    pesoKg: this.fb.control<number | null>(null,
      [Validators.required, Validators.min(20), Validators.max(300)]),
    alcancePieCm: this.fb.control<number | null>(null,
      [Validators.required, Validators.min(100), Validators.max(350)]),
    alcanceSaltoCm: this.fb.control<number | null>(null,
      [Validators.required, Validators.min(100), Validators.max(350)])
  });

  readonly resultados = signal<HistorialItem[]>([]);
  readonly empresas = signal<string[]>([]);
  readonly corrigiendo = signal<HistorialItem | null>(null);
  readonly cargando = signal(false);
  readonly enviando = signal(false);
  readonly mensajeOk = signal<string | null>(null);
  readonly errorGlobal = signal<string | null>(null);
  readonly puedeEditar = computed(() => this.auth.tieneRol('EVALUADOR', 'ADMIN'));
  readonly reenviando = signal(false);

  ngOnInit(): void {
    this.trabajadores.empresas().subscribe({
      next: (lista) => this.empresas.set(lista),
      error: () => this.empresas.set([])
    });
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
    this.mensajeOk.set(null);
    this.buscar();
  }

  corregir(item: HistorialItem): void {
    this.mensajeOk.set(null);
    this.errorGlobal.set(null);
    this.formImc.reset();
    this.formSalto.reset();
    this.corrigiendo.set(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarCorreccion(): void {
    this.corrigiendo.set(null);
  }

  guardarCorreccion(): void {
    const item = this.corrigiendo();
    if (!item) return;

    this.errorGlobal.set(null);
    const formulario = item.tipo === 'IMC' ? this.formImc : this.formSalto;
    if (formulario.invalid) {
      formulario.markAllAsTouched();
      return;
    }

     let peticion: Observable<unknown>;
    if (item.tipo === 'IMC') {
      const v = this.formImc.getRawValue();
      peticion = this.evaluaciones.corregirImc(item.evaluacionId,
        { pesoKg: v.pesoKg!, tallaM: v.tallaM! });
    } else {
      const v = this.formSalto.getRawValue();
      if (v.alcanceSaltoCm! < v.alcancePieCm!) {
        this.errorGlobal.set('El alcance en salto no puede ser menor al alcance de pie.');
        return;
      }
      peticion = this.evaluaciones.corregirSalto(item.evaluacionId,
        { pesoKg: v.pesoKg!, alcancePieCm: v.alcancePieCm!, alcanceSaltoCm: v.alcanceSaltoCm! });
    }

    this.enviando.set(true);
    peticion.subscribe({
      next: () => {
        this.enviando.set(false);
        this.corrigiendo.set(null);
        this.mensajeOk.set('Evaluacion corregida. Los resultados se recalcularon.');
        this.buscar();
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.errorGlobal.set(this.mensajeDetallado(e));
      }
    });
  }

  anular(item: HistorialItem): void {
    this.mensajeOk.set(null);
    this.errorGlobal.set(null);
    if (!confirm(`Anular esta evaluacion de ${item.trabajador}? Dejara de aparecer en el historial.`)) {
      return;
    }

    const peticion = item.tipo === 'IMC'
      ? this.evaluaciones.anularImc(item.evaluacionId)
      : this.evaluaciones.anularSalto(item.evaluacionId);

    peticion.subscribe({
      next: () => {
        this.mensajeOk.set('Evaluacion anulada.');
        this.buscar();
      },
      error: (e: HttpErrorResponse) => this.errorGlobal.set(this.mensajeDetallado(e))
    });
  }

    reenviar(item: HistorialItem): void {
    this.mensajeOk.set(null);
    this.errorGlobal.set(null);
    if (!confirm(`Reenviar el resultado de ${item.trabajador} a su correo registrado?`)) {
      return;
    }

    const peticion = item.tipo === 'IMC'
      ? this.evaluaciones.reenviarImc(item.evaluacionId)
      : this.evaluaciones.reenviarSalto(item.evaluacionId);

    this.reenviando.set(true);
    peticion.subscribe({
      next: (n) => {
        this.reenviando.set(false);
        if (n.estado === 'ENVIADO') {
          this.mensajeOk.set(`Resultado reenviado a ${n.destinatario}.`);
        } else {
          this.errorGlobal.set(
            `No se pudo enviar el correo a ${n.destinatario}. El intento quedo registrado como fallido.`
          );
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (e: HttpErrorResponse) => {
        this.reenviando.set(false);
        this.errorGlobal.set(this.mensajeDetallado(e));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  private mensajeDetallado(e: HttpErrorResponse): string {
    const err = leerError(e);
    const detalle = Object.values(err.campos).join('. ');
    return detalle ? `${err.global} ${detalle}` : err.global;
  }
}