import { Component, computed, input } from '@angular/core';

export interface BarraGrafico {
  etiqueta: string;
  valor: number;
  porcentaje: number;
}

@Component({
  selector: 'app-grafico-barras',
  template: `
    <figure>
      <figcaption>{{ titulo() }}</figcaption>

      @if (total() === 0) {
        <p class="vacio">Sin datos para graficar</p>
      } @else {
        @for (b of barras(); track b.etiqueta) {
          <div class="fila">
            <span class="etiqueta">{{ b.etiqueta }}</span>
            <div class="pista">
              <div class="barra" [style.width.%]="ancho(b)"></div>
            </div>
            <span class="valor">{{ b.valor }} ({{ b.porcentaje }}%)</span>
          </div>
        }
      }
    </figure>
  `,
  styles: `
    figure { margin: 0 0 24px; }
    figcaption { font-weight: bold; margin-bottom: 12px; }
    .fila { display: grid; grid-template-columns: 170px 1fr 110px; gap: 12px; align-items: center; margin-bottom: 8px; }
    .etiqueta { font-size: 14px; }
    .valor { font-size: 14px; text-align: right; }
    .pista { background: #e6e1d3; height: 22px; border-radius: 6px; overflow: hidden; }
    .barra { height: 100%; background: #00C2B5; border-right: 2px solid #151515; min-width: 0; }
  `
})
export class GraficoBarrasComponent {
  readonly titulo = input.required<string>();
  readonly barras = input.required<BarraGrafico[]>();

  readonly total = computed(() => this.barras().reduce((suma, b) => suma + b.valor, 0));
  private readonly maximo = computed(() => Math.max(0, ...this.barras().map((b) => b.valor)));

  ancho(b: BarraGrafico): number {
    const max = this.maximo();
    return max === 0 ? 0 : (b.valor / max) * 100;
  }
}