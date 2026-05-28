import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionListResponse, SessionSummaryResponse } from '../../shared/api/api-contracts';
import { SessionFilterDraft } from '../telemetry-query-state';
import { SessionsPage } from './sessions-page';

interface SessionsHarness {
  sessionFilters: SessionFilterDraft;
  applyFilters(): void;
  resetFilters(): void;
  retry(): void;
  pageChanged(event: { readonly first?: number; readonly rows?: number }): void;
  changeSort(sort: 'durationSeconds'): void;
}

describe('SessionsPage', () => {
  function setup(queryParams: Record<string, string> = {}): {
    fixture: ComponentFixture<SessionsPage>;
    http: HttpTestingController;
    router: Router;
  } {
    TestBed.configureTestingModule({
      imports: [SessionsPage],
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

    const fixture = TestBed.createComponent(SessionsPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    return { fixture, http, router };
  }

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('loads session results from the API and renders drilldown links', () => {
    const { fixture, http } = setup();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        '[aria-label="Session results loading"]',
      ),
    ).not.toBeNull();
    flushDefaultSessions(http, sessionListResponse());
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Sessions');
    expect(compiled.textContent).toContain('4 matches');
    expect(compiled.textContent).toContain('Basilisk');
    expect(compiled.textContent).toContain('Void Garden');
    expect(
      compiled.querySelector<HTMLAnchorElement>('a.table-link')?.getAttribute('href'),
    ).toContain('/sessions/sample-session-draco-004');
  });

  it('applies filters, pagination, sorting, and reset through URL state', () => {
    const { fixture, http, router } = setup();
    flushDefaultSessions(http, sessionListResponse());

    const component = fixture.componentInstance as unknown as SessionsHarness;
    component.sessionFilters = {
      from: new Date(2026, 4, 3),
      to: null,
      build: 'v0.6.1-alpha',
      platform: 'macos',
      player: 'Citrine',
      area: 'Void Garden',
      hasDeaths: true,
      hasErrors: true,
      minDuration: 300,
      maxDuration: 420,
    };
    component.applyFilters();

    http
      .expectOne(
        '/api/sessions?from=2026-05-03T00:00:00.000Z&build=v0.6.1-alpha&platform=macos&player=Citrine&area=Void%20Garden&hasDeaths=true&hasErrors=true&minDuration=300&maxDuration=420&page=1&pageSize=25&sort=startedAt&direction=desc',
      )
      .flush(
        sessionListResponse({
          totalCount: 1,
          items: [sessionSummary('sample-session-citrine-003')],
        }),
      );
    fixture.detectChanges();

    expect(router.navigate).toHaveBeenCalledWith([], {
      relativeTo: TestBed.inject(ActivatedRoute),
      queryParams: {
        from: '2026-05-03T00:00:00.000Z',
        build: 'v0.6.1-alpha',
        platform: 'macos',
        player: 'Citrine',
        area: 'Void Garden',
        hasDeaths: true,
        hasErrors: true,
        minDuration: 300,
        maxDuration: 420,
        page: 1,
        pageSize: 25,
        sort: 'startedAt',
        direction: 'desc',
      },
    });
    expect(fixture.nativeElement.textContent).toContain('Citrine');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a.table-link')?.href,
    ).toContain('player=Citrine');

    component.pageChanged({ first: 25, rows: 25 });
    http
      .expectOne(
        '/api/sessions?from=2026-05-03T00:00:00.000Z&build=v0.6.1-alpha&platform=macos&player=Citrine&area=Void%20Garden&hasDeaths=true&hasErrors=true&minDuration=300&maxDuration=420&page=2&pageSize=25&sort=startedAt&direction=desc',
      )
      .flush(sessionListResponse({ page: 2, totalCount: 1, items: [] }));

    component.pageChanged({});
    http
      .expectOne(
        '/api/sessions?from=2026-05-03T00:00:00.000Z&build=v0.6.1-alpha&platform=macos&player=Citrine&area=Void%20Garden&hasDeaths=true&hasErrors=true&minDuration=300&maxDuration=420&page=1&pageSize=25&sort=startedAt&direction=desc',
      )
      .flush(
        sessionListResponse({
          totalCount: 1,
          items: [sessionSummary('sample-session-citrine-003')],
        }),
      );

    component.changeSort('durationSeconds');
    http
      .expectOne(
        '/api/sessions?from=2026-05-03T00:00:00.000Z&build=v0.6.1-alpha&platform=macos&player=Citrine&area=Void%20Garden&hasDeaths=true&hasErrors=true&minDuration=300&maxDuration=420&page=1&pageSize=25&sort=durationSeconds&direction=asc',
      )
      .flush(
        sessionListResponse({
          totalCount: 1,
          items: [sessionSummary('sample-session-citrine-003')],
        }),
      );

    component.changeSort('durationSeconds');
    http
      .expectOne(
        '/api/sessions?from=2026-05-03T00:00:00.000Z&build=v0.6.1-alpha&platform=macos&player=Citrine&area=Void%20Garden&hasDeaths=true&hasErrors=true&minDuration=300&maxDuration=420&page=1&pageSize=25&sort=durationSeconds&direction=desc',
      )
      .flush(
        sessionListResponse({
          totalCount: 1,
          items: [sessionSummary('sample-session-citrine-003')],
        }),
      );

    component.resetFilters();
    flushDefaultSessions(http, sessionListResponse());
  });

  it('starts from existing route query parameters', () => {
    const { fixture, http } = setup({
      player: 'Cassiopeia',
      hasErrors: 'true',
      page: '2',
      pageSize: '10',
      sort: 'errorCount',
      direction: 'asc',
    });

    http
      .expectOne(
        '/api/sessions?player=Cassiopeia&hasErrors=true&page=2&pageSize=10&sort=errorCount&direction=asc',
      )
      .flush(sessionListResponse({ page: 2, pageSize: 10 }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Cassiopeia');
    expect(fixture.nativeElement.textContent).toContain('errorCount asc');
  });

  it('renders the empty state', () => {
    const { fixture, http } = setup();
    flushDefaultSessions(http, sessionListResponse({ totalCount: 0, items: [] }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No sessions match');
  });

  it('renders the error state and retries the session request', () => {
    const { fixture, http } = setup();
    http
      .expectOne('/api/sessions?page=1&pageSize=25&sort=startedAt&direction=desc')
      .flush('Database unavailable', {
        status: 503,
        statusText: 'Service Unavailable',
      });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('API request failed');

    (fixture.componentInstance as unknown as SessionsHarness).retry();
    flushDefaultSessions(http, sessionListResponse());
  });
});

function flushDefaultSessions(http: HttpTestingController, response: SessionListResponse): void {
  http.expectOne('/api/sessions?page=1&pageSize=25&sort=startedAt&direction=desc').flush(response);
}

function sessionListResponse(overrides: Partial<SessionListResponse> = {}): SessionListResponse {
  const items = overrides.items ?? [
    sessionSummary('sample-session-draco-004'),
    sessionSummary('sample-session-citrine-003'),
    sessionSummary('sample-session-basilisk-002'),
    sessionSummary('sample-session-aurora-001'),
  ];

  return {
    page: 1,
    pageSize: 25,
    totalCount: items.length,
    items,
    ...overrides,
  };
}

function sessionSummary(sessionId: string): SessionSummaryResponse {
  const profiles: Record<
    string,
    Pick<
      SessionSummaryResponse,
      | 'buildVersion'
      | 'platform'
      | 'durationSeconds'
      | 'eventCount'
      | 'killCount'
      | 'deathCount'
      | 'errorCount'
      | 'longFrameCount'
      | 'firstArea'
      | 'lastArea'
    > & { readonly player: string; readonly linked: boolean }
  > = {
    'sample-session-draco-004': {
      player: 'Cassiopeia',
      linked: false,
      buildVersion: 'v0.6.2-alpha',
      platform: 'editor',
      durationSeconds: 347,
      eventCount: 10,
      killCount: 2,
      deathCount: 0,
      errorCount: 1,
      longFrameCount: 1,
      firstArea: 'Cradle',
      lastArea: 'Titans Shadow',
    },
    'sample-session-citrine-003': {
      player: 'Citrine',
      linked: true,
      buildVersion: 'v0.6.1-alpha',
      platform: 'macos',
      durationSeconds: 370,
      eventCount: 11,
      killCount: 1,
      deathCount: 1,
      errorCount: 0,
      longFrameCount: 1,
      firstArea: 'Cradle',
      lastArea: 'Void Garden',
    },
    'sample-session-basilisk-002': {
      player: 'Basilisk',
      linked: true,
      buildVersion: 'v0.6.1-alpha',
      platform: 'linux',
      durationSeconds: 461,
      eventCount: 14,
      killCount: 2,
      deathCount: 0,
      errorCount: 0,
      longFrameCount: 0,
      firstArea: 'The Belt',
      lastArea: 'Dread Halo',
    },
    'sample-session-aurora-001': {
      player: 'Aurora',
      linked: false,
      buildVersion: 'v0.6.0-alpha',
      platform: 'windows',
      durationSeconds: 326,
      eventCount: 13,
      killCount: 1,
      deathCount: 0,
      errorCount: 0,
      longFrameCount: 1,
      firstArea: 'Cradle',
      lastArea: 'Rust Bucket',
    },
  };
  const profile = profiles[sessionId];

  return {
    sessionId,
    player: {
      lookupId: `player-${profile.player.toLowerCase()}-00000000`,
      displayName: profile.player,
      hasLinkedSteamAccount: profile.linked,
    },
    sessionNumber: 1,
    buildVersion: profile.buildVersion,
    platform: profile.platform,
    startedAt: '2026-05-04T16:05:00Z',
    endedAt: '2026-05-04T16:10:47Z',
    durationSeconds: profile.durationSeconds,
    eventCount: profile.eventCount,
    killCount: profile.killCount,
    deathCount: profile.deathCount,
    errorCount: profile.errorCount,
    longFrameCount: profile.longFrameCount,
    bossEventCount: 0,
    energyCollected: 7,
    firstArea: profile.firstArea,
    lastArea: profile.lastArea,
    areas: [profile.firstArea ?? 'Unknown', profile.lastArea ?? 'Unknown'],
  };
}
