import { Component, computed, input } from '@angular/core';

export interface PuntoGrafico {
  etiqueta: string;
  valor: number;
  detalle?: string;
}

export interface Referencia {
  valor: number;
  etiqueta: string;
}

@Component({
  selector: 'app-grafico-linea',
  template: `
    <figure>
      <figcaption>{{ titulo() }}</figcaption>

      @if (puntos().length === 0) {
        <p class="vacio">Sin evaluaciones en el rango seleccionado</p>
      } @else {
        <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" role="img" [attr.aria-label]="titulo()">
          @for (t of ticks(); track $index) {
            <line [attr.x1]="L" [attr.x2]="W - R" [attr.y1]="t.y" [attr.y2]="t.y"
                  stroke="#d9d9d9" stroke-width="1" />
            <text [attr.x]="L - 8" [attr.y]="t.y + 4" text-anchor="end" font-size="12"
                  fill="#555">{{ t.etiqueta }}</text>
          }

          @for (r of refs(); track $index) {
            <line [attr.x1]="L" [attr.x2]="W - R" [attr.y1]="r.y" [attr.y2]="r.y"
                  stroke="#a3190f" stroke-width="1.5" stroke-dasharray="6 4" />
            <text [attr.x]="L + 6" [attr.y]="r.y - 5" font-size="12" fill="#a3190f">{{ r.etiqueta }}</text>
          }

          <polyline [attr.points]="linea()" fill="none" stroke="#151515" stroke-width="3"
                    stroke-linejoin="round" />

          @for (c of coords(); track $index) {
            <circle [attr.cx]="c.x" [attr.cy]="c.y" r="7" fill="#00C2B5" stroke="#151515"
                    stroke-width="2">
              <title>{{ c.detalle }}</title>
            </circle>
            @if (coords().length <= 12) {
              <text [attr.x]="c.x" [attr.y]="c.y - 14" text-anchor="middle" font-size="12"
                    font-weight="bold" fill="#151515">{{ c.valor }}</text>
            }
            @if ($index % paso() === 0) {
              <text [attr.x]="c.x" [attr.y]="H - 20" text-anchor="middle" font-size="12"
                    fill="#555">{{ c.etiqueta }}</text>
            }
          }
        </svg>
        @if (unidad()) {
          <p class="nota">Valores en {{ unidad() }}. Pasa el cursor sobre un punto para ver el detalle.</p>
        }
      }
    </figure>
  `,
  styles: `
    figure { margin: 0 0 24px; }
    figcaption { font-weight: bold; margin-bottom: 8px; }
    svg { width: 100%; height: auto; background: #fff; border: 1px solid rgba(21, 21, 21, 0.18); border-radius: 8px; }
  `
})
export class GraficoLineaComponent {
  readonly titulo = input.required<string>();
  readonly puntos = input.required<PuntoGrafico[]>();
  readonly unidad = input('');
  readonly referencias = input<Referencia[]>([]);

  readonly W = 800;
  readonly H = 320;
  readonly L = 64;
  readonly R = 36;
  private readonly T = 36;
  private readonly B = 56;

  readonly dominio = computed(() => {
    const valores = this.puntos().map((p) => p.valor);
    if (valores.length === 0) return { lo: 0, hi: 1 };
    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const margen = Math.max((max - min) * 0.25, max * 0.05, 1);
    return { lo: min - margen, hi: max + margen };
  });

  readonly coords = computed(() => {
    const lista = this.puntos();
    const n = lista.length;
    const ancho = this.W - this.L - this.R;
    return lista.map((p, i) => ({
      x: n === 1 ? this.L + ancho / 2 : this.L + (i * ancho) / (n - 1),
      y: this.y(p.valor),
      valor: p.valor,
      etiqueta: p.etiqueta,
      detalle: p.detalle ?? `${p.etiqueta}: ${p.valor}`
    }));
  });

  readonly linea = computed(() => this.coords().map((c) => `${c.x},${c.y}`).join(' '));

  readonly ticks = computed(() => {
    const { lo, hi } = this.dominio();
    return Array.from({ length: 5 }, (_, i) => {
      const valor = lo + (i * (hi - lo)) / 4;
      return { y: this.y(valor), etiqueta: valor.toFixed(1) };
    });
  });

  readonly refs = computed(() => {
    const { lo, hi } = this.dominio();
    return this.referencias()
      .filter((r) => r.valor > lo && r.valor < hi)
      .map((r) => ({ y: this.y(r.valor), etiqueta: r.etiqueta }));
  });

  readonly paso = computed(() => Math.max(1, Math.ceil(this.puntos().length / 8)));

  private y(valor: number): number {
    const { lo, hi } = this.dominio();
    return this.T + ((hi - valor) / (hi - lo)) * (this.H - this.T - this.B);
  }
}