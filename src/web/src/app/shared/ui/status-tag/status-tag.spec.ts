import { TestBed } from '@angular/core/testing';

import { StatusTag, StatusTone } from './status-tag';

describe('StatusTag', () => {
  it('renders every status tone', () => {
    const tones: readonly StatusTone[] = ['ok', 'info', 'warn', 'danger', 'neutral'];

    for (const tone of tones) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [StatusTag] });
      const fixture = TestBed.createComponent(StatusTag);
      fixture.componentRef.setInput('label', `${tone} label`);
      fixture.componentRef.setInput('tone', tone);
      fixture.componentRef.setInput('icon', 'pi pi-check');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain(`${tone} label`);
      expect(compiled.querySelector('.pi-check')).not.toBeNull();
    }
  });
});
