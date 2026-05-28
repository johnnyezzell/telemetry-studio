import { Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';

export type UiState = 'loading' | 'empty' | 'error' | 'ready';

@Component({
  selector: 'app-state-panel',
  imports: [ButtonModule, ProgressSpinnerModule],
  templateUrl: './state-panel.html',
})
export class StatePanel {
  readonly state = input.required<UiState>();
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly icon = input<string>('pi pi-info-circle');
  readonly actionLabel = input<string>('');
  readonly action = output<void>();

  protected emitAction(): void {
    this.action.emit();
  }
}
