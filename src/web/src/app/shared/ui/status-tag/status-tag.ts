import { Component, computed, input } from '@angular/core';
import { TagModule } from 'primeng/tag';

export type StatusTone = 'ok' | 'info' | 'warn' | 'danger' | 'neutral';
type TagSeverity = 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast';

const STATUS_SEVERITY: Record<StatusTone, TagSeverity> = {
  ok: 'success',
  info: 'info',
  warn: 'warn',
  danger: 'danger',
  neutral: 'secondary',
};

@Component({
  selector: 'app-status-tag',
  imports: [TagModule],
  templateUrl: './status-tag.html',
})
export class StatusTag {
  readonly label = input.required<string>();
  readonly tone = input<StatusTone>('neutral');
  readonly icon = input<string>('pi pi-info-circle');

  protected readonly severity = computed(() => STATUS_SEVERITY[this.tone()]);
}
