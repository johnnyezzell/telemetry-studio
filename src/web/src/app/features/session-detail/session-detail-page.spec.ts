import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  SessionDetailResponse,
  SessionTimelineResponse,
  TimelineEventCategory,
  TimelineEventResponse,
} from '../../shared/api/api-contracts';
import { SessionDetailPage } from './session-detail-page';

interface SessionDetailHarness {
  sessionId: string;
  metrics(): readonly unknown[];
  categorySummaries(): readonly {
    readonly category: TimelineEventCategory;
    readonly count: number;
  }[];
  selectedEventMetadata(): readonly unknown[];
  filteredEvents(): readonly TimelineEventResponse[];
  formatDuration(seconds: number): string;
  retry(): void;
  toggleCategory(category: TimelineEventCategory, checked: boolean): void;
  openEvent(telemetryEvent: TimelineEventResponse): void;
  closeDrawer(): void;
}

describe('SessionDetailPage', () => {
  function setup(
    queryParams: Record<string, string> = {},
    sessionId: string | null = 'sample-session-aurora-001',
  ): {
    fixture: ComponentFixture<SessionDetailPage>;
    http: HttpTestingController;
  } {
    TestBed.configureTestingModule({
      imports: [SessionDetailPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap:
                sessionId === null ? convertToParamMap({}) : convertToParamMap({ sessionId }),
              queryParamMap: convertToParamMap(queryParams),
            },
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(SessionDetailPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    return { fixture, http };
  }

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('loads the summary, area segments, timeline, and return search context', () => {
    const { fixture, http } = setup({
      player: 'Citrine',
      page: '2',
      pageSize: '10',
      sort: 'errorCount',
      direction: 'asc',
    });
    const component = fixture.componentInstance as unknown as SessionDetailHarness;

    expect(component.metrics()).toEqual([]);
    expect(component.filteredEvents()).toEqual([]);
    expect(component.categorySummaries().every((summary) => summary.count === 0)).toBeTrue();
    expect(component.selectedEventMetadata()).toEqual([]);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[aria-label="Session detail loading"]'),
    ).not.toBeNull();

    flushSession(http, sessionDetail(), sessionTimeline());
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Session Detail');
    expect(compiled.textContent).toContain('Aurora');
    expect(compiled.textContent).toContain('Rust Bucket');
    expect(compiled.textContent).toContain('Killed Drone');
    expect(compiled.textContent).toContain('Long frame 42.7ms');
    expect(compiled.textContent).toContain('4 of 4');
    expect(compiled.querySelector<HTMLAnchorElement>('.heading-actions a')?.href).toContain(
      'player=Citrine',
    );
  });

  it('filters timeline categories and opens redacted event metadata', () => {
    const { fixture, http } = setup();
    flushSession(http, sessionDetail(), sessionTimeline());
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as SessionDetailHarness;
    component.toggleCategory('combat', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Killed Drone');
    expect(component.filteredEvents().length).toBe(3);

    component.toggleCategory('combat', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Killed Drone');

    component.openEvent(sessionTimeline().events[1]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('weapon');
    expect(fixture.nativeElement.textContent).toContain('PulseBlaster');
    expect(fixture.nativeElement.textContent).not.toContain('sample-steam-1001');

    component.closeDrawer();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('PulseBlaster');
  });

  it('supports duration formatting branches', () => {
    const { fixture, http } = setup();
    flushSession(http, sessionDetail(), sessionTimeline());
    const component = fixture.componentInstance as unknown as SessionDetailHarness;

    expect(component.formatDuration(8)).toBe('8 sec');
    expect(component.formatDuration(120)).toBe('2 min');
    expect(component.formatDuration(125)).toBe('2 min 5 sec');
    expect(component.formatDuration(3600)).toBe('1 hr');
    expect(component.formatDuration(3720)).toBe('1 hr 2 min');
  });

  it('uses safe defaults for missing route ids and no-issue metric tones', () => {
    const { fixture, http } = setup({}, null);
    const component = fixture.componentInstance as unknown as SessionDetailHarness;

    expect(component.sessionId).toBe('');
    http.expectOne('/api/sessions/').flush(
      sessionDetail({
        deathCount: 0,
        errorCount: 0,
        longFrameCount: 0,
      }),
    );
    http.expectOne('/api/sessions//timeline').flush(sessionTimeline());
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('0 deaths, 0 boss events');
    expect(fixture.nativeElement.textContent).toContain('0 long frames');
  });

  it('renders the empty state when a session has no timeline events', () => {
    const { fixture, http } = setup();
    flushSession(http, sessionDetail(), { sessionId: 'sample-session-aurora-001', events: [] });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No timeline events');
  });

  it('renders the error state and retries the session detail request', () => {
    const { fixture, http } = setup();
    const component = fixture.componentInstance as unknown as SessionDetailHarness;

    http.expectOne('/api/sessions/sample-session-aurora-001/timeline').flush({
      sessionId: 'sample-session-aurora-001',
      events: [],
    });
    http.expectOne('/api/sessions/sample-session-aurora-001').flush('Missing', {
      status: 404,
      statusText: 'Not Found',
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('API request failed');

    component.toggleCategory('death', false);
    component.retry();
    flushSession(http, sessionDetail(), sessionTimeline());
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Killed Drone');

    component.closeDrawer();
    component.toggleCategory('death', true);
    component.openEvent(sessionTimeline().events[0]);
    component.closeDrawer();
  });
});

function flushSession(
  http: HttpTestingController,
  detail: SessionDetailResponse,
  timeline: SessionTimelineResponse,
): void {
  http.expectOne('/api/sessions/sample-session-aurora-001').flush(detail);
  http.expectOne('/api/sessions/sample-session-aurora-001/timeline').flush(timeline);
}

function sessionDetail(
  summaryOverrides: Partial<SessionDetailResponse['summary']> = {},
): SessionDetailResponse {
  return {
    summary: {
      sessionId: 'sample-session-aurora-001',
      player: {
        lookupId: 'player-aurora-00000000',
        displayName: 'Aurora',
        hasLinkedSteamAccount: false,
      },
      sessionNumber: 1,
      buildVersion: 'v0.6.0-alpha',
      platform: 'windows',
      startedAt: '2026-05-01T14:00:00Z',
      endedAt: '2026-05-01T14:05:26Z',
      durationSeconds: 326,
      eventCount: 4,
      killCount: 1,
      deathCount: 1,
      errorCount: 1,
      longFrameCount: 1,
      bossEventCount: 0,
      energyCollected: 3,
      firstArea: 'Cradle',
      lastArea: 'Rust Bucket',
      areas: ['Cradle', 'Rust Bucket'],
      ...summaryOverrides,
    },
    areaSegments: [
      {
        area: 'Cradle',
        startedAt: '2026-05-01T14:00:00Z',
        endedAt: '2026-05-01T14:03:06Z',
        durationSeconds: 186,
        eventCount: 2,
        killCount: 1,
        deathCount: 0,
        errorCount: 0,
        longFrameCount: 1,
      },
      {
        area: 'Rust Bucket',
        startedAt: '2026-05-01T14:03:20Z',
        endedAt: '2026-05-01T14:05:26Z',
        durationSeconds: 126,
        eventCount: 2,
        killCount: 0,
        deathCount: 1,
        errorCount: 1,
        longFrameCount: 0,
      },
    ],
    notableEvents: [],
  };
}

function sessionTimeline(): SessionTimelineResponse {
  return {
    sessionId: 'sample-session-aurora-001',
    events: [
      event(1, 0, 'session_start', 'lifecycle', 'Cradle', 'session start', {}),
      event(4, 65, 'enemy_killed', 'combat', 'Cradle', 'Killed Drone', {
        enemyType: 'Drone',
        weapon: 'PulseBlaster',
      }),
      event(6, 131, 'long_frame', 'performance', 'Cradle', 'Long frame 42.7ms', {
        frameMs: '42.7',
      }),
      event(11, 312, 'death', 'death', 'Rust Bucket', 'Death: shield_break', {
        reason: 'shield_break',
      }),
    ],
  };
}

function event(
  sequenceId: number,
  elapsedSeconds: number,
  eventId: string,
  category: TimelineEventCategory,
  area: string | null,
  label: string,
  metadata: Readonly<Record<string, string>>,
): TimelineEventResponse {
  return {
    sequenceId,
    timestamp: '2026-05-01T14:00:00Z',
    elapsedSeconds,
    eventId,
    category,
    area,
    value: null,
    label,
    metadata,
  };
}
