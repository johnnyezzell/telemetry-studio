import { TestBed } from '@angular/core/testing';

import { App } from './app';
import { appConfig } from './app.config';
import { TELEMETRY_API_CONFIG, TelemetryApiConfig } from './shared/api/api-config';

describe('App', () => {
  async function configureShell(apiConfig?: TelemetryApiConfig): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        ...appConfig.providers,
        ...(apiConfig ? [{ provide: TELEMETRY_API_CONFIG, useValue: apiConfig }] : []),
      ],
    }).compileComponents();
  }

  it('creates the Telemetry Studio shell', async () => {
    await configureShell();
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('renders navigation, status, and health endpoint', async () => {
    await configureShell();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const navLinks = Array.from(compiled.querySelectorAll<HTMLAnchorElement>('.nav-link')).map(
      (link) => link.textContent?.trim(),
    );
    expect(compiled.querySelector('.brand-name')?.textContent).toContain('Telemetry Studio');
    expect(navLinks).toEqual([
      'Dashboard',
      'Sessions',
      'Players',
      'Diagnostics',
      'Design Insights',
    ]);
    expect(compiled.textContent).toContain('Seeded public sample');
    expect(compiled.querySelector<HTMLAnchorElement>('.health-link')?.getAttribute('href')).toBe(
      '/api/health',
    );
  });

  it('renders configured environment labels', async () => {
    await configureShell({
      baseUrl: '/sample-api',
      datasetLabel: 'Mock seed',
      environmentLabel: 'Component test',
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Mock seed');
    expect(compiled.textContent).toContain('Component test');
    expect(compiled.querySelector<HTMLAnchorElement>('.health-link')?.getAttribute('href')).toBe(
      '/sample-api/health',
    );
  });
});
