import { TestBed } from '@angular/core/testing';

import { MetricCard, MetricTone } from './metric-card';

describe('MetricCard', () => {
  it('renders metric content and tones', () => {
    const tones: readonly MetricTone[] = ['neutral', 'good', 'warn', 'danger', 'info'];

    for (const tone of tones) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [MetricCard] });
      const fixture = TestBed.createComponent(MetricCard);
      fixture.componentRef.setInput('label', 'Sessions');
      fixture.componentRef.setInput('value', 12);
      fixture.componentRef.setInput('detail', `${tone} detail`);
      fixture.componentRef.setInput('icon', 'pi pi-table');
      fixture.componentRef.setInput('tone', tone);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector(`.metric-card--${tone}`)).not.toBeNull();
      expect(compiled.textContent).toContain('Sessions');
      expect(compiled.textContent).toContain('12');
      expect(compiled.textContent).toContain(`${tone} detail`);
    }
  });
});
