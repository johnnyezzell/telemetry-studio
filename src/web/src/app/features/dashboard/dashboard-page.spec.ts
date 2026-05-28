import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OverviewResponse, SessionListResponse } from '../../shared/api/api-contracts';
import { TelemetryFilterDraft } from '../telemetry-query-state';
import { DashboardPage } from './dashboard-page';

interface DashboardHarness {
  dashboardFilters: TelemetryFilterDraft;
  applyFilters(): void;
  resetFilters(): void;
  retry(): void;
}

describe('DashboardPage', () => {
  function setup(queryParams: Record<string, string> = {}): {
    fixture: ComponentFixture<DashboardPage>;
    http: HttpTestingController;
    router: Router;
  } {
    TestBed.configureTestingModule({
      imports: [DashboardPage],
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

    const fixture = TestBed.createComponent(DashboardPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    return { fixture, http, router };
  }

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('renders loading skeletons and then overview dashboard metrics', () => {
    const { fixture, http } = setup();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        '[aria-label="Dashboard metrics loading"]',
      ),
    ).not.toBeNull();
    flushDashboard(http, overviewResponse(), sessionListResponse());
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Dashboard');
    expect(compiled.textContent).toContain('Players');
    expect(compiled.textContent).toContain('4 sessions in scope');
    expect(compiled.textContent).toContain('Build Mix');
    expect(compiled.textContent).toContain('Session Duration Trend');
    expect(compiled.textContent).toContain('Needs Attention');
    expect(compiled.querySelector<HTMLAnchorElement>('a[href^="/sessions"]')).not.toBeNull();
  });

  it('applies and resets shareable dashboard filters', () => {
    const { fixture, http, router } = setup();
    flushDashboard(http, overviewResponse(), sessionListResponse());

    const component = fixture.componentInstance as unknown as DashboardHarness;
    component.dashboardFilters = {
      from: new Date(2026, 4, 2),
      to: null,
      build: 'v0.6.1-alpha',
      platform: 'linux',
    };
    component.applyFilters();

    const filteredOverview = http.expectOne(
      '/api/overview?from=2026-05-02T00:00:00.000Z&build=v0.6.1-alpha&platform=linux',
    );
    const filteredSessions = http.expectOne(
      '/api/sessions?from=2026-05-02T00:00:00.000Z&build=v0.6.1-alpha&platform=linux&page=1&pageSize=100&sort=startedAt&direction=asc',
    );
    filteredOverview.flush(overviewResponse({ sessionCount: 1, playerCount: 1 }));
    filteredSessions.flush(sessionListResponse({ totalCount: 1 }));
    fixture.detectChanges();

    expect(router.navigate).toHaveBeenCalledWith([], {
      relativeTo: TestBed.inject(ActivatedRoute),
      queryParams: {
        from: '2026-05-02T00:00:00.000Z',
        build: 'v0.6.1-alpha',
        platform: 'linux',
      },
    });
    expect(fixture.nativeElement.textContent).toContain('v0.6.1-alpha');

    component.resetFilters();
    flushDashboard(http, overviewResponse(), sessionListResponse());
    expect(router.navigate).toHaveBeenCalledWith([], {
      relativeTo: TestBed.inject(ActivatedRoute),
      queryParams: {},
    });
  });

  it('renders the empty state', () => {
    const { fixture, http } = setup();
    flushDashboard(
      http,
      overviewResponse({ sessionCount: 0, playerCount: 0 }),
      sessionListResponse({ totalCount: 0, items: [] }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No sessions match');
  });

  it('renders the error state and retries the dashboard request', () => {
    const { fixture, http } = setup();
    const overviewRequest = http.expectOne('/api/overview');
    const sessionsRequest = http.expectOne(
      '/api/sessions?page=1&pageSize=100&sort=startedAt&direction=asc',
    );
    sessionsRequest.flush(sessionListResponse());
    overviewRequest.flush('Database unavailable', {
      status: 503,
      statusText: 'Service Unavailable',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('API request failed');
    (fixture.componentInstance as unknown as DashboardHarness).retry();
    flushDashboard(http, overviewResponse(), sessionListResponse());
  });
});

function flushDashboard(
  http: HttpTestingController,
  overview: OverviewResponse,
  sessions: SessionListResponse,
): void {
  http.expectOne('/api/overview').flush(overview);
  http.expectOne('/api/sessions?page=1&pageSize=100&sort=startedAt&direction=asc').flush(sessions);
}

function overviewResponse(totals: Partial<OverviewResponse['totals']> = {}): OverviewResponse {
  const sessionCount = totals.sessionCount ?? 4;
  const playerCount = totals.playerCount ?? 4;

  return {
    range: {
      from: null,
      to: null,
      generatedAt: '2026-05-27T12:00:00Z',
      timeZone: 'UTC',
    },
    totals: {
      sessionCount,
      playerCount,
      eventCount: 48,
      killCount: 6,
      deathCount: 2,
      errorCount: 3,
      longFrameCount: 3,
      bossEventCount: 4,
      energyCollected: 10,
      averageDurationSeconds: 376,
      ...totals,
    },
    builds:
      sessionCount === 0
        ? []
        : [
            { key: 'v0.6.1-alpha', sessionCount: 2, eventCount: 25 },
            { key: 'v0.6.2-alpha', sessionCount: 1, eventCount: 10 },
            { key: 'v0.6.0-alpha', sessionCount: 1, eventCount: 13 },
          ],
    platforms:
      sessionCount === 0
        ? []
        : [
            { key: 'linux', sessionCount: 1, eventCount: 14 },
            { key: 'macos', sessionCount: 1, eventCount: 11 },
            { key: 'editor', sessionCount: 1, eventCount: 10 },
            { key: 'windows', sessionCount: 1, eventCount: 13 },
          ],
    areas:
      sessionCount === 0
        ? []
        : [
            {
              area: 'Dread Halo',
              sessionCount: 1,
              eventCount: 8,
              deathCount: 0,
              errorCount: 0,
              longFrameCount: 0,
              averageCompletionSeconds: 426,
            },
          ],
    attention: [
      { kind: 'errors', label: 'Errors', count: 3 },
      { kind: 'deaths', label: 'Deaths', count: 2 },
      { kind: 'longFrames', label: 'Long frames', count: 3 },
    ],
  };
}

function sessionListResponse(overrides: Partial<SessionListResponse> = {}): SessionListResponse {
  return {
    page: 1,
    pageSize: 100,
    totalCount: overrides.items?.length ?? overrides.totalCount ?? 4,
    items: overrides.items ?? [
      sessionSummary('sample-session-aurora-001', 'Aurora', 326),
      sessionSummary('sample-session-basilisk-002', 'Basilisk', 461),
      sessionSummary('sample-session-citrine-003', 'Citrine', 370),
      sessionSummary('sample-session-draco-004', 'Cassiopeia', 347),
    ],
    ...overrides,
  };
}

function sessionSummary(
  sessionId: string,
  player: string,
  durationSeconds: number,
): SessionListResponse['items'][number] {
  return {
    sessionId,
    player: {
      lookupId: `player-${player.toLowerCase()}-00000000`,
      displayName: player,
      hasLinkedSteamAccount: player !== 'Aurora',
    },
    sessionNumber: 1,
    buildVersion: 'v0.6.1-alpha',
    platform: 'linux',
    startedAt: '2026-05-02T18:15:00Z',
    endedAt: '2026-05-02T18:22:41Z',
    durationSeconds,
    eventCount: 14,
    killCount: 2,
    deathCount: 0,
    errorCount: 0,
    longFrameCount: 0,
    bossEventCount: 4,
    energyCollected: 7,
    firstArea: 'Cradle',
    lastArea: 'Dread Halo',
    areas: ['Cradle', 'Dread Halo'],
  };
}
