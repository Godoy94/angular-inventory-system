import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface ChartSeries {
  name: string;
  color: string;
  values: number[];
}

/** Gráfico de barras agrupadas em SVG, sem dependências externas. */
@Component({
  selector: 'app-bar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="chart">
      <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" role="img" [attr.aria-label]="ariaLabel()" preserveAspectRatio="xMidYMid meet">
        @for (tick of ticks(); track tick.value) {
          <line [attr.x1]="left" [attr.x2]="width - 8" [attr.y1]="tick.y" [attr.y2]="tick.y" class="chart__grid" />
          <text [attr.x]="left - 6" [attr.y]="tick.y + 4" text-anchor="end" class="chart__tick">{{ tick.value }}</text>
        }
        @for (bar of bars(); track bar.key) {
          <rect [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="bar.w" [attr.height]="bar.h" [attr.fill]="bar.color" rx="2">
            <title>{{ bar.title }}</title>
          </rect>
        }
        @for (label of labelPositions(); track label.text) {
          <text [attr.x]="label.x" [attr.y]="height - 8" text-anchor="middle" class="chart__tick">{{ label.text }}</text>
        }
      </svg>
      <figcaption class="chart__legend">
        @for (s of series(); track s.name) {
          <span><i [style.background]="s.color"></i>{{ s.name }}</span>
        }
      </figcaption>
    </figure>
  `,
})
export class BarChart {
  readonly labels = input.required<string[]>();
  readonly series = input.required<ChartSeries[]>();
  readonly ariaLabel = input('Gráfico de barras');

  protected readonly width = 640;
  protected readonly height = 440;
  protected readonly left = 40;
  private readonly top = 12;
  private readonly bottom = 28;

  private readonly max = computed(() => {
    const peak = Math.max(1, ...this.series().flatMap((s) => s.values));
    const magnitude = 10 ** Math.floor(Math.log10(peak));
    return Math.ceil(peak / magnitude) * magnitude;
  });

  protected readonly ticks = computed(() => {
    const plotH = this.height - this.top - this.bottom;
    return [0, 0.25, 0.5, 0.75, 1].map((f) => ({ value: Math.round(this.max() * f), y: this.top + plotH * (1 - f) }));
  });

  protected readonly bars = computed(() => {
    const plotH = this.height - this.top - this.bottom;
    const plotW = this.width - this.left - 8;
    const groupW = plotW / Math.max(1, this.labels().length);
    const series = this.series();
    const barW = Math.max(2, (groupW * 0.7) / Math.max(1, series.length));
    return series.flatMap((s, si) =>
      s.values.map((v, i) => {
        const h = (v / this.max()) * plotH;
        return {
          key: `${s.name}-${i}`,
          x: this.left + i * groupW + groupW * 0.15 + si * barW,
          y: this.top + plotH - h,
          w: barW - 1,
          h,
          color: s.color,
          title: `${s.name} · ${this.labels()[i]}: ${v}`,
        };
      }),
    );
  });

  protected readonly labelPositions = computed(() => {
    const groupW = (this.width - this.left - 8) / Math.max(1, this.labels().length);
    return this.labels().map((text, i) => ({ text, x: this.left + i * groupW + groupW / 2 }));
  });
}
