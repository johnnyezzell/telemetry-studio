import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  BuildRegressionResponse,
  DiagnosticEventListResponse,
} from '../../shared/api/api-contracts';
import { DiagnosticsPage } from './diagnostics-page';

interface DiagnosticsHarness {
  diagnosticsFilters: {
    from: Date | null;
    to: Date | null;
    build: string | null;
    platform: string | null;
    area: string | null;
  };
  errorItems(): readonly unknown[];
  longFrameItems(): readonly unknown[];
  regressionItems(): readonly unknown[];
  formatMilliseconds(value: number | null): string;
  deltaSeverity(value: number): string;
  applyFilters(): void;
  resetFilters(): void;
  retry(): void;
}

describe('DiagnosticsPage', () => {
  function setup(queryParams: Record<string, string> = {}): {
    fixture: ComponentFixture<DiagnosticsPage>;
    http: HttpTestingController;
    router: Router;
  } {
    TestBed.configureTestingModule({
      imports: [DiagnosticsPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(queryParams),
            },
          },
        },
      ],
    });

    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);

    const fixture = TestBed.createComponent(DiagnosticsPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    return { fixture, http, router };
  }

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('loads errors, long frames, and build regressions', () => {
    const { fixture, http } = setup();
    const component = fixture.componentInstance as unknown as DiagnosticsHarness;

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[aria-label="Diagnostics loading"]'),
    ).not.toBeNull();
    expect(component.errorItems()).toEqual([]);
    expect(component.longFrameItems()).toEqual([]);
    expect(component.regressionItems()).toEqual([]);
    expect(component.formatMilliseconds(null)).toBe('n/a');
    expect(component.deltaSeverity(-1)).toBe('success');
    flushDiagnostics(http);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Diagnostics');
    expect(compiled.textContent).toContain('Errors And Exceptions');
    expect(compiled.textContent).toContain('Void Garden');
    expect(compiled.textContent).toContain('Long Frames');
    expect(compiled.textContent).toContain('Build Regression View');
    expect(compiled.querySelector<HTMLAnchorElement>('a.table-link')?.href).toContain(
      '/sessions/sample-session-citrine-003',
    );
  });

  it('applies and resets diagnostic filters through URL state', () => {
    const { fixture, http, router } = setup();
    flushDiagnostics(http);

    const component = fixture.componentInstance as unknown as DiagnosticsHarness;
    component.diagnosticsFilters = {
      from: new Date(2026, 4, 3),
      to: null,
      build: 'v0.6.1-alpha',
      platform: 'macos',
      area: 'Void Garden',
    };
    component.applyFilters();

    flushDiagnostics(
      http,
      '?from=2026-05-03T00:00:00.000Z&build=v0.6.1-alpha&platform=macos&area=Void%20Garden',
    );
    fixture.detectChanges();

    expect(router.navigate).toHaveBeenCalledWith([], {
      relativeTo: TestBed.inject(ActivatedRoute),
      queryParams: {
        from: '2026-05-03T00:00:00.000Z',
        build: 'v0.6.1-alpha',
        platform: 'macos',
        area: 'Void Garden',
      },
    });
    expect(fixture.nativeElement.textContent).toContain('v0.6.1-alpha');

    component.resetFilters();
    flushDiagnostics(http);
  });

  it('starts from route query params and renders empty and error states', () => {
    const { fixture, http } = setup({ area: 'Dread Halo' });

    flushDiagnostics(http, '?area=Dread%20Halo', {
      errors: diagnosticListResponse([]),
      longFrames: diagnosticListResponse([]),
      regressions: { range: emptyRange, builds: [] },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No diagnostic rows');

    (fixture.componentInstance as unknown as DiagnosticsHarness).retry();
    http
      .expectOne('/api/diagnostics/long-frames?area=Dread%20Halo')
      .flush(diagnosticListResponse([]));
    http.expectOne('/api/diagnostics/build-regressions?area=Dread%20Halo').flush({
      range: emptyRange,
      builds: [],
    });
    http.expectOne('/api/diagnostics/errors?area=Dread%20Halo').flush('Unavailable', {
      status: 503,
      statusText: 'Service Unavailable',
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('API request failed');
  });

  it('normalizes blank route filters', () => {
    const { fixture, http } = setup({ area: '   ' });

    flushDiagnostics(http);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Errors And Exceptions');
  });
});

function flushDiagnostics(
  http: HttpTestingController,
  query = '',
  responses: {
    readonly errors?: DiagnosticEventListResponse;
    readonly longFrames?: DiagnosticEventListResponse;
    readonly regressions?: BuildRegressionResponse;
  } = {},
): void {
  http
    .expectOne(`/api/diagnostics/errors${query}`)
    .flush(responses.errors ?? diagnosticListResponse());
  http
    .expectOne(`/api/diagnostics/long-frames${query}`)
    .flush(responses.longFrames ?? diagnosticListResponse([diagnosticEvent(33, 'long_frame')]));
  http
    .expectOne(`/api/diagnostics/build-regressions${query}`)
    .flush(responses.regressions ?? buildRegressionResponse());
}

function diagnosticListResponse(
  items = [diagnosticEvent(36, 'error')],
): DiagnosticEventListResponse {
  return {
    range: emptyRange,
    totalCount: items.length,
    items,
  };
}

function diagnosticEvent(sequenceId: number, eventId: 'error' | 'long_frame') {
  return {
    sequenceId,
    sessionId: 'sample-session-citrine-003',
    player: {
      lookupId: 'player-citrine-00000000',
      displayName: 'Citrine',
      hasLinkedSteamAccount: true,
    },
    buildVersion: 'v0.6.1-alpha',
    platform: 'macos',
    timestamp: '2026-05-03T09:45:30Z',
    eventId,
    area: 'Void Garden',
    value: eventId === 'long_frame' ? 67.4 : 1,
    severity: eventId === 'error' ? 'error' : 'info',
    label: eventId === 'error' ? 'error error' : 'Long frame 67ms',
    timelineAnchor: `event-${sequenceId}`,
    metadata: {},
  };
}

function buildRegressionResponse(): BuildRegressionResponse {
  return {
    range: emptyRange,
    builds: [
      {
        buildVersion: 'v0.6.1-alpha',
        sessionCount: 2,
        errorCount: 1,
        longFrameCount: 1,
        deathCount: 1,
        averageDurationSeconds: 415.5,
        errorDelta: 1,
        longFrameDelta: 0,
        deathDelta: -1,
        averageDurationDeltaSeconds: 89.5,
      },
    ],
  };
}

const emptyRange = {
  from: null,
  to: null,
  generatedAt: '2026-05-27T00:00:00Z',
  timeZone: 'UTC',
};
