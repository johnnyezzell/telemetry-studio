import { Component, computed, input } from '@angular/core';

import { TimelineEventCategory } from '../../api/api-contracts';

export type EventCategory = TimelineEventCategory;

interface EventCategoryView {
  readonly label: string;
  readonly icon: string;
}

const CATEGORY_VIEW: Record<EventCategory, EventCategoryView> = {
  lifecycle: { label: 'Lifecycle', icon: 'pi pi-play-circle' },
  area: { label: 'Area', icon: 'pi pi-map' },
  encounter: { label: 'Encounter', icon: 'pi pi-sitemap' },
  combat: { label: 'Combat', icon: 'pi pi-bolt' },
  death: { label: 'Death', icon: 'pi pi-exclamation-triangle' },
  boss: { label: 'Boss', icon: 'pi pi-star' },
  error: { label: 'Error', icon: 'pi pi-times-circle' },
  performance: { label: 'Performance', icon: 'pi pi-gauge' },
};

@Component({
  selector: 'app-event-category-tag',
  templateUrl: './event-category-tag.html',
})
export class EventCategoryTag {
  readonly category = input.required<EventCategory>();

  protected readonly view = computed(() => CATEGORY_VIEW[this.category()]);
  protected readonly className = computed(
    () => `event-category-tag event-category-tag--${this.category()}`,
  );
}
