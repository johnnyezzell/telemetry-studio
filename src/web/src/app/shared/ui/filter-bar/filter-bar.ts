import { Component, computed, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';

export interface FilterChip {
  readonly label: string;
  readonly value: string;
}

@Component({
  selector: 'app-filter-bar',
  imports: [ButtonModule, TagModule],
  templateUrl: './filter-bar.html',
})
export class FilterBar {
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly activeFilters = input<readonly FilterChip[]>([]);
  readonly filtersReset = output<void>();

  protected readonly hasFilters = computed(() => this.activeFilters().length > 0);

  protected resetFilters(): void {
    this.filtersReset.emit();
  }
}
