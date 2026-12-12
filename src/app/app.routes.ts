import { Routes } from '@angular/router';
import { inicioGuard, rolGuard } from './core/guards';
import { EvaluacionImcComponent } from './pages/evaluacion-imc/evaluacion-imc.component';
import { EvaluacionSaltoComponent } from './pages/evaluacion-salto/evaluacion-salto.component';
import { HistorialComponent } from './pages/historial/historial.component';
import { LoginComponent } from './pages/login/login.component';
import { TrabajadorRegistroComponent } from './pages/trabajador-registro/trabajador-registro.component';
import { EvolucionComponent } from './pages/evolucion/evolucion.component';
import { UsuariosComponent } from './pages/usuarios/usuarios.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', pathMatch: 'full', canActivate: [inicioGuard], children: [] },
  {
    path: 'trabajadores',
    component: TrabajadorRegistroComponent,
    canActivate: [rolGuard('EVALUADOR', 'ADMIN')]
  },
  {
    path: 'evaluacion-imc',
    component: EvaluacionImcComponent,
    canActivate: [rolGuard('EVALUADOR', 'ADMIN')]
  },
  {
    path: 'evaluacion-salto',
    component: EvaluacionSaltoComponent,
    canActivate: [rolGuard('EVALUADOR', 'ADMIN')]
  },
  {
    path: 'historial',
    component: HistorialComponent,
    canActivate: [rolGuard('EVALUADOR', 'MEDICO', 'ADMIN')]
  },

  {
    path: 'evolucion',
    component: EvolucionComponent,
    canActivate: [rolGuard('MEDICO', 'ADMIN')]
  },
  {
    path: 'usuarios',
    component: UsuariosComponent,
    canActivate: [rolGuard('ADMIN')]
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [rolGuard('MEDICO', 'ADMIN')]
  },
  { path: '**', redirectTo: '' }
];