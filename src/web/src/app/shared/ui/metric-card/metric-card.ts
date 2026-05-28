import { Component, computed, input } from '@angular/core';

export type MetricTone = 'neutral' | 'good' | 'warn' | 'danger' | 'info';

@Component({
  selector: 'app-metric-card',
  templateUrl: './metric-card.html',
})
export class MetricCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly detail = input<string>('');
  readonly icon = input<string>('pi pi-chart-line');
  readonly tone = input<MetricTone>('neutral');

  protected readonly className = computed(() => `metric-card metric-card--${this.tone()}`);
}
