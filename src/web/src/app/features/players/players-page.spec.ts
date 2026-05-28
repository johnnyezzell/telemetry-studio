import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  PlayerDetailResponse,
  SessionListResponse,
  SessionSummaryResponse,
} from '../../shared/api/api-contracts';
import { PlayersPage } from './players-page';

interface PlayersHarness {
  metrics(): readonly unknown[];
  selectedPlayerSessions(): readonly unknown[];
  retry(): void;
}

describe('PlayersPage', () => {
  function setup(playerId: string | null = null): {
    fixture: ComponentFixture<PlayersPage>;
    http: HttpTestingController;
  } {
    TestBed.configureTestingModule({
      imports: [PlayersPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: playerId === null ? convertToParamMap({}) : convertToParamMap({ playerId }),
            },
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(PlayersPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    return { fixture, http };
  }

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('renders the player roster and select-player state', () => {
    const { fixture, http } = setup();
    const component = fixture.componentInstance as unknown as PlayersHarness;

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[aria-label="Players loading"]'),
    ).not.toBeNull();
    expect(component.metrics()).toEqual([]);
    expect(component.selectedPlayerSessions()).toEqual([]);
    http.expectOne('/api/sessions?page=1&pageSize=100&sort=startedAt&direction=desc').flush(
      sessionListResponse({
        items: [
          sessionSummary('Aurora', '2026-05-03T09:40:00Z'),
          sessionSummary('Aurora', '2026-05-04T09:40:00Z'),
          sessionSummary('Aurora', '2026-05-02T09:40:00Z'),
          sessionSummary('Basilisk'),
        ],
      }),
    );
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Players');
    expect(compiled.textContent).toContain('Aurora');
    expect(compiled.textContent).toContain('Basilisk');
    expect(compiled.textContent).toContain('Select a player');
    expect(compiled.querySelector<HTMLAnchorElement>('a.table-link')?.href).toContain('/players/');
  });

  it('loads player detail with anomalies and session history', () => {
    const { fixture, http } = setup('player-citrine-00000000');

    http
      .expectOne('/api/sessions?page=1&pageSize=100&sort=startedAt&direction=desc')
      .flush(sessionListResponse());
    http.expectOne('/api/players/player-citrine-00000000').flush(playerDetailResponse());
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Citrine');
    expect(compiled.textContent).toContain('Raw telemetry identifiers stay server-side');
    expect(compiled.textContent).toContain('Recent Anomalies');
    expect(compiled.textContent).toContain('Long frame 67ms');
    expect(compiled.textContent).toContain('Session History');
    expect(compiled.querySelector<HTMLAnchorElement>('a[href*="event-33"]')).not.toBeNull();
  });

  it('renders no-issue metric tones for quiet player detail', () => {
    const { fixture, http } = setup('player-aurora-00000000');
    const session = sessionSummary('Aurora');

    http
      .expectOne('/api/sessions?page=1&pageSize=100&sort=startedAt&direction=desc')
      .flush(sessionListResponse());
    http.expectOne('/api/players/player-aurora-00000000').flush(
      playerDetailResponse({
        session,
        deathCount: 0,
        errorCount: 0,
        longFrameCount: 0,
        recentAnomalies: [],
      }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No recent anomalies');
    expect(fixture.nativeElement.textContent).toContain('0 deaths');
    expect(fixture.nativeElement.textContent).toContain('0 long frames');
  });

  it('renders empty and error states and supports retry', () => {
    const { fixture, http } = setup();

    http
      .expectOne('/api/sessions?page=1&pageSize=100&sort=startedAt&direction=desc')
      .flush(sessionListResponse({ totalCount: 0, items: [] }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No players found');

    (fixture.componentInstance as unknown as PlayersHarness).retry();
    http
      .expectOne('/api/sessions?page=1&pageSize=100&sort=startedAt&direction=desc')
      .flush('Unavailable', {
        status: 503,
        statusText: 'Service Unavailable',
      });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('API request failed');

    (fixture.componentInstance as unknown as PlayersHarness).retry();
    http
      .expectOne('/api/sessions?page=1&pageSize=100&sort=startedAt&direction=desc')
      .flush(sessionListResponse());
  });

  it('renders the error state when player detail fails', () => {
    const { fixture, http } = setup('player-missing-00000000');

    http
      .expectOne('/api/sessions?page=1&pageSize=100&sort=startedAt&direction=desc')
      .flush(sessionListResponse());
    http.expectOne('/api/players/player-missing-00000000').flush('Missing', {
      status: 404,
      statusText: 'Not Found',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('API request failed');
  });
});

function sessionListResponse(overrides: Partial<SessionListResponse> = {}): SessionListResponse {
  const items = overrides.items ?? [sessionSummary('Aurora'), sessionSummary('Basilisk')];

  return {
    page: 1,
    pageSize: 100,
    totalCount: items.length,
    items,
    ...overrides,
  };
}

function playerDetailResponse(
  overrides: Partial<PlayerDetailResponse> & { readonly session?: SessionSummaryResponse } = {},
): PlayerDetailResponse {
  const session = overrides.session ?? sessionSummary('Citrine');

  return {
    player: session.player,
    sessionCount: 1,
    totalPlaytimeSeconds: 370,
    lastPlayedAt: '2026-05-03T09:46:10Z',
    killCount: 1,
    deathCount: 1,
    errorCount: 1,
    longFrameCount: 1,
    builds: [{ key: 'v0.6.1-alpha', sessionCount: 1, eventCount: 11 }],
    platforms: [{ key: 'macos', sessionCount: 1, eventCount: 11 }],
    recentAnomalies: [
      {
        kind: 'performance',
        label: 'Long frame 67ms',
        sessionId: session.sessionId,
        sequenceId: 33,
        timestamp: '2026-05-03T09:43:18Z',
        area: 'Void Garden',
      },
    ],
    sessions: [session],
    identifierPolicy: {
      rawIdentifierAvailable: false,
      rawIdentifier: null,
      message: 'Raw telemetry identifiers stay server-side in the public sample dataset.',
    },
    ...overrides,
  };
}

function sessionSummary(
  player: string,
  startedAt = '2026-05-03T09:40:00Z',
): SessionSummaryResponse {
  return {
    sessionId: `sample-session-${player.toLowerCase()}-001`,
    player: {
      lookupId: `player-${player.toLowerCase()}-00000000`,
      displayName: player,
      hasLinkedSteamAccount: player !== 'Aurora',
    },
    sessionNumber: 1,
    buildVersion: player === 'Aurora' ? 'v0.6.0-alpha' : 'v0.6.1-alpha',
    platform: player === 'Aurora' ? 'windows' : 'macos',
    startedAt,
    endedAt: '2026-05-03T09:46:10Z',
    durationSeconds: player === 'Aurora' ? 326 : 370,
    eventCount: 11,
    killCount: 1,
    deathCount: player === 'Aurora' ? 0 : 1,
    errorCount: player === 'Aurora' ? 0 : 1,
    longFrameCount: 1,
    bossEventCount: 0,
    energyCollected: 4,
    firstArea: 'Cradle',
    lastArea: player === 'Aurora' ? 'Rust Bucket' : 'Void Garden',
    areas: ['Cradle', player === 'Aurora' ? 'Rust Bucket' : 'Void Garden'],
  };
}
