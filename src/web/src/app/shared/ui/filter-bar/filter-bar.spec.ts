import { TestBed } from '@angular/core/testing';

import { FilterBar } from './filter-bar';

describe('FilterBar', () => {
  it('renders the empty filter state', () => {
    TestBed.configureTestingModule({ imports: [FilterBar] });
    const fixture = TestBed.createComponent(FilterBar);
    fixture.componentRef.setInput('title', 'Session filters');
    fixture.componentRef.setInput('description', 'Filter session data.');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Session filters');
    expect(compiled.textContent).toContain('Filter session data.');
    expect(compiled.textContent).toContain('No filters');
  });

  it('renders active filters and emits reset', () => {
    TestBed.configureTestingModule({ imports: [FilterBar] });
    const fixture = TestBed.createComponent(FilterBar);
    let resetCount = 0;
    fixture.componentRef.setInput('title', 'Session filters');
    fixture.componentRef.setInput('activeFilters', [{ label: 'build', value: 'v0.6.0-alpha' }]);
    fixture.componentInstance.filtersReset.subscribe(() => {
      resetCount += 1;
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLButtonElement>('button[aria-label="Reset filters"]')?.click();

    expect(compiled.textContent).toContain('v0.6.0-alpha');
    expect(resetCount).toBe(1);
  });
});
