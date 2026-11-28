import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError, TrabajadorResponse } from '../../core/models/trabajador.model';
import { TrabajadorService } from '../../core/services/trabajador.service';

type Campo = 'nombres' | 'apellidos' | 'dni' | 'correo' | 'empresa';

@Component({
  selector: 'app-trabajador-registro',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="card">
      <h1>Registrar trabajador</h1>

      @if (mensajeOk()) {
        <div class="alert ok">{{ mensajeOk() }}</div>
      }
      @if (errorGlobal()) {
        <div class="alert error">{{ errorGlobal() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        <div class="grid">
          <label>Nombres
            <input formControlName="nombres" maxlength="80" />
            @if (error('nombres'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>Apellidos
            <input formControlName="apellidos" maxlength="80" />
            @if (error('apellidos'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>DNI
            <input formControlName="dni" maxlength="8" inputmode="numeric" />
            @if (error('dni'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>Correo
            <input formControlName="correo" type="email" maxlength="120" />
            @if (error('correo'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>Empresa
            <input formControlName="empresa" maxlength="120" />
            @if (error('empresa'); as e) { <small class="error">{{ e }}</small> }
          </label>
        </div>

        <div class="acciones">
          <button type="submit" [disabled]="enviando()">
            {{ enviando() ? 'Guardando...' : 'Registrar' }}
          </button>
          <button type="button" class="secundario" (click)="limpiar()">Limpiar</button>
        </div>
      </form>
    </section>

    <section class="card">
      <h2>Trabajadores registrados ({{ trabajadores().length }})</h2>
      <div class="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Nombres</th><th>Apellidos</th><th>DNI</th>
              <th>Correo</th><th>Empresa</th><th>Registro</th>
            </tr>
          </thead>
          <tbody>
            @for (t of trabajadores(); track t.id) {
              <tr>
                <td>{{ t.nombres }}</td>
                <td>{{ t.apellidos }}</td>
                <td>{{ t.dni }}</td>
                <td>{{ t.correo }}</td>
                <td>{{ t.empresa }}</td>
                <td>{{ t.fechaRegistro | date: 'dd/MM/yyyy HH:mm' }}</td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="vacio">No hay trabajadores registrados</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `
})
export class TrabajadorRegistroComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(TrabajadorService);

  readonly form = this.fb.group({
    nombres: ['', [Validators.required, Validators.maxLength(80)]],
    apellidos: ['', [Validators.required, Validators.maxLength(80)]],
    dni: ['', [Validators.required, Validators.pattern(/^\d{8}$/)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    empresa: ['', [Validators.required, Validators.maxLength(120)]]
  });

  readonly trabajadores = signal<TrabajadorResponse[]>([]);
  readonly enviando = signal(false);
  readonly mensajeOk = signal<string | null>(null);
  readonly errorGlobal = signal<string | null>(null);
  readonly erroresServidor = signal<Record<string, string>>({});

  ngOnInit(): void {
    this.cargar();
  }

  guardar(): void {
    this.limpiarMensajes();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    this.service.registrar(this.form.getRawValue()).subscribe({
      next: (t) => {
        this.enviando.set(false);
        this.mensajeOk.set(`Trabajador registrado: ${t.nombres} ${t.apellidos} (DNI ${t.dni})`);
        this.form.reset();
        this.cargar();
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.manejarError(e);
      }
    });
  }

  limpiar(): void {
    this.form.reset();
    this.limpiarMensajes();
  }

  error(campo: Campo): string | null {
    const servidor = this.erroresServidor()[campo];
    if (servidor) return servidor;

    const control = this.form.controls[campo];
    if (!control.touched || !control.errors) return null;
    if (control.errors['required']) return 'Campo obligatorio';
    if (control.errors['pattern']) return 'El DNI debe tener 8 digitos';
    if (control.errors['email']) return 'Correo con formato invalido';
    if (control.errors['maxlength']) return 'Excede la longitud maxima';
    return 'Valor invalido';
  }

  private cargar(): void {
    this.service.listar().subscribe({
      next: (lista) => this.trabajadores.set([...lista].reverse()),
      error: (e: HttpErrorResponse) => this.manejarError(e)
    });
  }

  private manejarError(e: HttpErrorResponse): void {
    const api = e.error as ApiError | null;
    if (e.status === 0) {
      this.errorGlobal.set('No se pudo conectar con el servidor. Verifica que el backend este en ejecucion.');
    } else if (e.status === 400 && api?.errores) {
      this.erroresServidor.set(api.errores);
      this.errorGlobal.set('Revisa los datos ingresados.');
    } else {
      this.errorGlobal.set(api?.mensaje ?? 'Ocurrio un error inesperado.');
    }
  }

  private limpiarMensajes(): void {
    this.mensajeOk.set(null);
    this.errorGlobal.set(null);
    this.erroresServidor.set({});
  }
}