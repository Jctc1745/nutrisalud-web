import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError, TrabajadorResponse } from '../../core/models/trabajador.model';
import { TrabajadorService } from '../../core/services/trabajador.service';

type Campo = 'nombres' | 'apellidos' | 'dni' | 'correo' | 'empresa';

@Component({
  selector: 'app-trabajador-registro',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="card">
      <h1>{{ editandoId() === null ? 'Registrar trabajador' : 'Modificar trabajador' }}</h1>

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
            @if (enviando()) { Guardando... }
            @else if (editandoId() === null) { Registrar }
            @else { Guardar cambios }
          </button>
          @if (editandoId() === null) {
            <button type="button" class="secundario" (click)="limpiar()">Limpiar</button>
          } @else {
            <button type="button" class="secundario" (click)="cancelarEdicion()">Cancelar edicion</button>
          }
        </div>
      </form>
    </section>

    <section class="card">
      <h2>Trabajadores registrados ({{ visibles().length }})</h2>

      <div class="grid" style="margin-bottom: 16px">
        <label>Buscar por DNI
          <input #q maxlength="8" inputmode="numeric" placeholder="Escribe un DNI"
                 (input)="busqueda.set(q.value)" />
        </label>
      </div>

      <div class="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Nombres</th><th>Apellidos</th><th>DNI</th><th>Correo</th>
              <th>Empresa</th><th>Registro</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (t of visibles(); track t.id) {
              <tr [class.fila-edicion]="t.id === editandoId()">
                <td>{{ t.nombres }}</td>
                <td>{{ t.apellidos }}</td>
                <td>{{ t.dni }}</td>
                <td>{{ t.correo }}</td>
                <td>{{ t.empresa }}</td>
                <td>{{ t.fechaRegistro | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td><button type="button" class="sm" (click)="editar(t)">Editar</button></td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="vacio">No se encontraron trabajadores</td></tr>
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
  readonly busqueda = signal('');
  readonly visibles = computed(() => {
    const q = this.busqueda().trim();
    return q ? this.trabajadores().filter((t) => t.dni.includes(q)) : this.trabajadores();
  });

  readonly editandoId = signal<number | null>(null);
  readonly enviando = signal(false);
  readonly mensajeOk = signal<string | null>(null);
  readonly errorGlobal = signal<string | null>(null);
  readonly erroresServidor = signal<Record<string, string>>({});

  ngOnInit(): void {
    this.cargar();
  }

  editar(t: TrabajadorResponse): void {
    this.limpiarMensajes();
    this.editandoId.set(t.id);
    this.form.setValue({
      nombres: t.nombres,
      apellidos: t.apellidos,
      dni: t.dni,
      correo: t.correo,
      empresa: t.empresa
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarEdicion(): void {
    this.editandoId.set(null);
    this.form.reset();
    this.limpiarMensajes();
  }

  guardar(): void {
    this.limpiarMensajes();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const id = this.editandoId();
    if (id !== null && !confirm('Guardar los cambios de este trabajador?')) {
      return;
    }

    const valor = this.form.getRawValue();
    const peticion = id === null ? this.service.registrar(valor) : this.service.modificar(id, valor);

    this.enviando.set(true);
    peticion.subscribe({
      next: (t) => {
        this.enviando.set(false);
        this.mensajeOk.set(
          id === null
            ? `Trabajador registrado: ${t.nombres} ${t.apellidos} (DNI ${t.dni})`
            : `Trabajador actualizado: ${t.nombres} ${t.apellidos} (DNI ${t.dni})`
        );
        this.editandoId.set(null);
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