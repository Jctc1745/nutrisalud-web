import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { leerError } from '../../core/api-error';
import { Rol } from '../../core/models/auth.model';
import { UsuarioResponse } from '../../core/models/usuario.model';
import { AuthService } from '../../core/services/auth.service';
import { UsuarioService } from '../../core/services/usuario.service';

type Campo = 'username' | 'password' | 'nombreCompleto' | 'rol';

const PATRON_USERNAME = /^[a-zA-Z0-9._]{4,50}$/;
const PATRON_PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

const ETIQUETA_ROL: Record<Rol, string> = {
  ADMIN: 'Administrador',
  EVALUADOR: 'Evaluador',
  MEDICO: 'Medico ocupacional'
};

@Component({
  selector: 'app-usuarios',
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <section class="card">
      <h1>{{ editandoId() === null ? 'Crear usuario' : 'Modificar usuario' }}</h1>

      @if (mensajeOk()) {
        <div class="alert ok">{{ mensajeOk() }}</div>
      }
      @if (errorGlobal()) {
        <div class="alert error">{{ errorGlobal() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        <div class="grid">
          <label>Usuario
            <input formControlName="username" maxlength="50" autocomplete="off" />
            @if (error('username'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>Nombre completo
            <input formControlName="nombreCompleto" maxlength="120" />
            @if (error('nombreCompleto'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>Rol
            <select formControlName="rol">
              <option value="">-- Selecciona --</option>
              @for (r of roles; track r) {
                <option [value]="r">{{ etiquetaRol(r) }}</option>
              }
            </select>
            @if (error('rol'); as e) { <small class="error">{{ e }}</small> }
          </label>

          <label>{{ editandoId() === null ? 'Contrasena' : 'Nueva contrasena (opcional)' }}
            <input type="password" formControlName="password" autocomplete="new-password" />
            @if (error('password'); as e) { <small class="error">{{ e }}</small> }
          </label>
        </div>

        <p class="nota">
          La contrasena debe tener de 8 a 72 caracteres, con letras y numeros.
          @if (editandoId() !== null) { Dejala vacia para no cambiarla. }
        </p>

        <div class="acciones">
          <button type="submit" [disabled]="enviando()">
            @if (enviando()) { Guardando... }
            @else if (editandoId() === null) { Crear usuario }
            @else { Guardar cambios }
          </button>
          @if (editandoId() !== null) {
            <button type="button" class="secundario" (click)="cancelarEdicion()">Cancelar edicion</button>
          } @else {
            <button type="button" class="secundario" (click)="limpiar()">Limpiar</button>
          }
        </div>
      </form>
    </section>

    <section class="card">
      <h2>Usuarios del sistema ({{ usuarios().length }})</h2>
      <div class="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Usuario</th><th>Nombre</th><th>Rol</th><th>Estado</th><th>Creado</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (u of usuarios(); track u.id) {
              <tr [class.fila-edicion]="u.id === editandoId()">
                <td>{{ u.username }}</td>
                <td>{{ u.nombreCompleto }}</td>
                <td>{{ etiquetaRol(u.rol) }}</td>
                <td>
                  <span class="tag" [class.salto]="!u.activo">{{ u.activo ? 'Activo' : 'Inactivo' }}</span>
                </td>
                <td>{{ u.fechaCreacion | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>
                  <div class="acciones-fila">
                    <button type="button" class="sm" (click)="editar(u)">Editar</button>
                    @if (u.activo) {
                      @if (!esActual(u)) {
                        <button type="button" class="sm peligro" (click)="cambiarEstado(u, false)">Desactivar</button>
                      }
                    } @else {
                      <button type="button" class="sm" (click)="cambiarEstado(u, true)">Activar</button>
                    }
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="vacio">No hay usuarios registrados</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `
})
export class UsuariosComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(UsuarioService);
  private readonly auth = inject(AuthService);

  readonly roles: Rol[] = ['EVALUADOR', 'MEDICO', 'ADMIN'];

  readonly form = this.fb.group({
    username: ['', [Validators.required, Validators.pattern(PATRON_USERNAME)]],
    password: ['', [Validators.required, Validators.pattern(PATRON_PASSWORD)]],
    nombreCompleto: ['', [Validators.required, Validators.maxLength(120)]],
    rol: this.fb.control<Rol | ''>('', Validators.required)
  });

  readonly usuarios = signal<UsuarioResponse[]>([]);
  readonly editandoId = signal<number | null>(null);
  readonly enviando = signal(false);
  readonly mensajeOk = signal<string | null>(null);
  readonly errorGlobal = signal<string | null>(null);
  readonly erroresServidor = signal<Record<string, string>>({});

  ngOnInit(): void {
    this.cargar();
  }

  etiquetaRol(rol: Rol): string {
    return ETIQUETA_ROL[rol];
  }

  esActual(u: UsuarioResponse): boolean {
    return u.username.toLowerCase() === this.auth.username().toLowerCase();
  }

  editar(u: UsuarioResponse): void {
    this.limpiarMensajes();
    this.editandoId.set(u.id);
    this.form.controls.username.disable();
    this.form.controls.password.setValidators([Validators.pattern(PATRON_PASSWORD)]);
    this.form.controls.password.updateValueAndValidity();
    this.form.patchValue({
      username: u.username,
      password: '',
      nombreCompleto: u.nombreCompleto,
      rol: u.rol
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarEdicion(): void {
    this.volverACrear();
    this.limpiarMensajes();
  }

  limpiar(): void {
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
    const v = this.form.getRawValue();
    const rol = v.rol as Rol;

    const peticion = id === null
      ? this.service.crear({
          username: v.username,
          password: v.password,
          nombreCompleto: v.nombreCompleto,
          rol
        })
      : this.service.actualizar(id, {
          nombreCompleto: v.nombreCompleto,
          rol,
          password: v.password
        });

    this.enviando.set(true);
    peticion.subscribe({
      next: (u) => {
        this.enviando.set(false);
        this.mensajeOk.set(
          id === null ? `Usuario creado: ${u.username}` : `Usuario actualizado: ${u.username}`
        );
        this.volverACrear();
        this.cargar();
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        const err = leerError(e);
        this.errorGlobal.set(err.global);
        this.erroresServidor.set(err.campos);
      }
    });
  }

  cambiarEstado(u: UsuarioResponse, activar: boolean): void {
    this.limpiarMensajes();
    const accion = activar ? 'Activar' : 'Desactivar';
    if (!confirm(`${accion} al usuario ${u.username}?`)) {
      return;
    }

    const peticion = activar ? this.service.activar(u.id) : this.service.desactivar(u.id);
    peticion.subscribe({
      next: () => {
        this.mensajeOk.set(`Usuario ${activar ? 'activado' : 'desactivado'}: ${u.username}`);
        this.cargar();
      },
      error: (e: HttpErrorResponse) => this.errorGlobal.set(leerError(e).global)
    });
  }

  error(campo: Campo): string | null {
    const servidor = this.erroresServidor()[campo];
    if (servidor) return servidor;

    const control = this.form.controls[campo];
    if (!control.touched || !control.errors) return null;
    if (control.errors['required']) return 'Campo obligatorio';
    if (control.errors['pattern']) {
      return campo === 'username'
        ? 'De 4 a 50 caracteres: letras, numeros, punto o guion bajo'
        : 'De 8 a 72 caracteres, con letras y numeros';
    }
    if (control.errors['maxlength']) return 'Excede la longitud maxima';
    return 'Valor invalido';
  }

  private volverACrear(): void {
    this.editandoId.set(null);
    this.form.controls.username.enable();
    this.form.controls.password.setValidators([Validators.required, Validators.pattern(PATRON_PASSWORD)]);
    this.form.controls.password.updateValueAndValidity();
    this.form.reset();
  }

  private cargar(): void {
    this.service.listar().subscribe({
      next: (lista) => this.usuarios.set(lista),
      error: (e: HttpErrorResponse) => this.errorGlobal.set(leerError(e).global)
    });
  }

  private limpiarMensajes(): void {
    this.mensajeOk.set(null);
    this.errorGlobal.set(null);
    this.erroresServidor.set({});
  }
}