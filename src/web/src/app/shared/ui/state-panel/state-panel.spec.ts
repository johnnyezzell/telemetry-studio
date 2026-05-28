import { TestBed } from '@angular/core/testing';

import { StatePanel, UiState } from './state-panel';

describe('StatePanel', () => {
  it('renders loading and ready states', () => {
    const states: readonly UiState[] = ['loading', 'ready'];

    for (const state of states) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [StatePanel] });
      const fixture = TestBed.createComponent(StatePanel);
      fixture.componentRef.setInput('state', state);
      fixture.componentRef.setInput('title', 'Telemetry state');
      fixture.componentRef.setInput('message', 'State message');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.state-panel')?.getAttribute('aria-busy')).toBe(
        state === 'loading' ? 'true' : 'false',
      );
    }
  });

  it('renders empty and error states with optional actions', () => {
    const states: readonly UiState[] = ['empty', 'error'];

    for (const state of states) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [StatePanel] });
      const fixture = TestBed.createComponent(StatePanel);
      let actionCount = 0;
      fixture.componentRef.setInput('state', state);
      fixture.componentRef.setInput('title', `${state} title`);
      fixture.componentRef.setInput('message', `${state} message`);
      fixture.componentRef.setInput('actionLabel', 'Retry');
      fixture.componentInstance.action.subscribe(() => {
        actionCount += 1;
      });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      compiled.querySelector<HTMLButtonElement>('button')?.click();
      expect(compiled.textContent).toContain(`${state} title`);
      expect(compiled.textContent).toContain(`${state} message`);
      expect(actionCount).toBe(1);
    }
  });
});
