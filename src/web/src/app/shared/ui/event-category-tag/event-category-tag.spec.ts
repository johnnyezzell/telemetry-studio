import { TestBed } from '@angular/core/testing';

import { EventCategory, EventCategoryTag } from './event-category-tag';

describe('EventCategoryTag', () => {
  it('renders labels and classes for every timeline category', () => {
    const categories: readonly EventCategory[] = [
      'lifecycle',
      'area',
      'encounter',
      'combat',
      'death',
      'boss',
      'error',
      'performance',
    ];

    for (const category of categories) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [EventCategoryTag] });
      const fixture = TestBed.createComponent(EventCategoryTag);
      fixture.componentRef.setInput('category', category);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector(`.event-category-tag--${category}`)).not.toBeNull();
      expect(compiled.textContent?.trim().length).toBeGreaterThan(0);
    }
  });
});
