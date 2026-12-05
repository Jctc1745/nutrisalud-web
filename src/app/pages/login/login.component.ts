import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { leerError } from '../../core/api-error';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <section class="card login">
      <h1>Iniciar sesion</h1>

      @if (errorGlobal()) {
        <div class="alert error">{{ errorGlobal() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="ingresar()" novalidate>
        <div class="grid">
          <label>Usuario
            <input formControlName="username" autocomplete="username" />
            @if (form.controls.username.touched && form.controls.username.invalid) {
              <small class="error">El usuario es obligatorio</small>
            }
          </label>

          <label>Contrasena
            <input type="password" formControlName="password" autocomplete="current-password" />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <small class="error">La contrasena es obligatoria</small>
            }
          </label>
        </div>

        <div class="acciones">
          <button type="submit" [disabled]="enviando()">
            {{ enviando() ? 'Ingresando...' : 'Ingresar' }}
          </button>
        </div>
      </form>
    </section>
  `
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required]
  });

  readonly enviando = signal(false);
  readonly errorGlobal = signal<string | null>(null);

  ngOnInit(): void {
    if (this.auth.estaAutenticado()) {
      this.router.navigateByUrl(this.auth.rutaInicio());
    }
  }

  ingresar(): void {
    this.errorGlobal.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.enviando.set(false);
        this.router.navigateByUrl(this.auth.rutaInicio());
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.errorGlobal.set(leerError(e).global);
        this.form.controls.password.reset();
      }
    });
  }
}