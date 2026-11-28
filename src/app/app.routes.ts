import { Routes } from '@angular/router';
import { EvaluacionImcComponent } from './pages/evaluacion-imc/evaluacion-imc.component';
import { EvaluacionSaltoComponent } from './pages/evaluacion-salto/evaluacion-salto.component';
import { TrabajadorRegistroComponent } from './pages/trabajador-registro/trabajador-registro.component';
import { HistorialComponent } from './pages/historial/historial.component';

export const routes: Routes = [
  { path: '', redirectTo: 'trabajadores', pathMatch: 'full' },
  { path: 'trabajadores', component: TrabajadorRegistroComponent },
  { path: 'evaluacion-imc', component: EvaluacionImcComponent },
  { path: 'evaluacion-salto', component: EvaluacionSaltoComponent },
  { path: 'historial', component: HistorialComponent },
  { path: '**', redirectTo: 'trabajadores' }
];