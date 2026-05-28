import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TelemetryApiClient, buildTelemetryQueryParams } from './api-client';
import { TELEMETRY_API_CONFIG } from './api-config';

describe('TelemetryApiClient', () => {
  let client: TelemetryApiClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: TELEMETRY_API_CONFIG,
          useValue: {
            baseUrl: '/telemetry-api',
            datasetLabel: 'Test seed',
            environmentLabel: 'Unit test',
          },
        },
      ],
    });

    client = TestBed.inject(TelemetryApiClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('requests health and version metadata', () => {
    client.getHealth().subscribe((response) => {
      expect(response.status).toBe('ok');
    });
    http.expectOne('/telemetry-api/health').flush({
      status: 'ok',
      service: 'Telemetry Studio API',
    });

    client.getVersion().subscribe((response) => {
      expect(response.service).toBe('Telemetry Studio API');
    });
    http.expectOne('/telemetry-api/version').flush({
      service: 'Telemetry Studio API',
      version: '0.1.0',
      environment: 'Testing',
      generatedAt: '2026-05-27T00:00:00Z',
    });
  });

  it('builds overview and session query URLs', () => {
    client.getOverview().subscribe();
    http.expectOne('/telemetry-api/overview').flush({});

    client
      .getOverview({
        from: new Date('2026-05-01T00:00:00Z'),
        to: '2026-05-27T00:00:00Z',
        build: 'v0.6.0-alpha',
        platform: '',
      })
      .subscribe();

    const overviewRequest = http.expectOne(
      '/telemetry-api/overview?from=2026-05-01T00:00:00.000Z&to=2026-05-27T00:00:00Z&build=v0.6.0-alpha',
    );
    overviewRequest.flush({
      range: {
        from: null,
        to: null,
        generatedAt: '2026-05-27T00:00:00Z',
        timeZone: 'UTC',
      },
      totals: {
        sessionCount: 0,
        playerCount: 0,
        eventCount: 0,
        killCount: 0,
        deathCount: 0,
        errorCount: 0,
        longFrameCount: 0,
        bossEventCount: 0,
        energyCollected: 0,
        averageDurationSeconds: 0,
      },
      builds: [],
      platforms: [],
      areas: [],
      attention: [],
    });

    client.getSessions().subscribe();
    http.expectOne('/telemetry-api/sessions').flush({});

    client
      .getSessions({
        player: 'Aurora',
        area: 'Cradle',
        hasDeaths: true,
        hasErrors: false,
        minDuration: 120,
        maxDuration: null,
        page: 2,
        pageSize: 25,
        sort: 'startedAt',
        direction: 'desc',
      })
      .subscribe();

    const sessionsRequest = http.expectOne(
      '/telemetry-api/sessions?player=Aurora&area=Cradle&hasDeaths=true&hasErrors=false&minDuration=120&page=2&pageSize=25&sort=startedAt&direction=desc',
    );
    sessionsRequest.flush({
      page: 2,
      pageSize: 25,
      totalCount: 0,
      items: [],
    });
  });

  it('encodes session detail and timeline paths', () => {
    client.getSessionDetail('session one').subscribe();
    http.expectOne('/telemetry-api/sessions/session%20one').flush({
      summary: sessionSummary,
      areaSegments: [],
      notableEvents: [],
    });

    client.getSessionTimeline('session/with/slash').subscribe();
    http.expectOne('/telemetry-api/sessions/session%2Fwith%2Fslash/timeline').flush({
      sessionId: 'session/with/slash',
      events: [],
    });
  });

  it('requests phase 07 player diagnostics and design endpoints', () => {
    client.getPlayerDetail('player aurora').subscribe();
    http.expectOne('/telemetry-api/players/player%20aurora').flush({
      player: sessionSummary.player,
      sessionCount: 1,
      totalPlaytimeSeconds: 300,
      lastPlayedAt: '2026-05-27T00:05:00Z',
      killCount: 2,
      deathCount: 0,
      errorCount: 0,
      longFrameCount: 0,
      builds: [],
      platforms: [],
      recentAnomalies: [],
      sessions: [sessionSummary],
      identifierPolicy: {
        rawIdentifierAvailable: false,
        rawIdentifier: null,
        message: 'Raw identifiers stay server-side.',
      },
    });

    client.getDiagnosticErrors({ build: 'v0.6.1-alpha', area: 'Void Garden' }).subscribe();
    http
      .expectOne('/telemetry-api/diagnostics/errors?build=v0.6.1-alpha&area=Void%20Garden')
      .flush({
        range: emptyRange,
        totalCount: 0,
        items: [],
      });

    client.getDiagnosticLongFrames({ platform: 'editor' }).subscribe();
    http.expectOne('/telemetry-api/diagnostics/long-frames?platform=editor').flush({
      range: emptyRange,
      totalCount: 0,
      items: [],
    });

    client.getBuildRegressions({ from: '2026-05-01T00:00:00Z' }).subscribe();
    http.expectOne('/telemetry-api/diagnostics/build-regressions?from=2026-05-01T00:00:00Z').flush({
      range: emptyRange,
      builds: [],
    });

    client.getAreaPacing({ area: 'Dread Halo' }).subscribe();
    http.expectOne('/telemetry-api/design/area-pacing?area=Dread%20Halo').flush({
      range: emptyRange,
      areas: [],
      dropOffs: [],
    });

    client.getDeathSources().subscribe();
    http.expectOne('/telemetry-api/design/death-sources').flush({
      range: emptyRange,
      deathSources: [],
      enemyKills: [],
      bosses: [],
    });
  });

  it('uses empty query defaults for phase 07 collection endpoints', () => {
    client.getDiagnosticErrors().subscribe();
    http.expectOne('/telemetry-api/diagnostics/errors').flush({
      range: emptyRange,
      totalCount: 0,
      items: [],
    });

    client.getDiagnosticLongFrames().subscribe();
    http.expectOne('/telemetry-api/diagnostics/long-frames').flush({
      range: emptyRange,
      totalCount: 0,
      items: [],
    });

    client.getBuildRegressions().subscribe();
    http.expectOne('/telemetry-api/diagnostics/build-regressions').flush({
      range: emptyRange,
      builds: [],
    });

    client.getAreaPacing().subscribe();
    http.expectOne('/telemetry-api/design/area-pacing').flush({
      range: emptyRange,
      areas: [],
      dropOffs: [],
    });
  });
});

describe('buildTelemetryQueryParams', () => {
  it('serializes supported query values and skips empty values', () => {
    const params = buildTelemetryQueryParams({
      from: new Date('2026-05-01T00:00:00Z'),
      build: 'v0.6.0-alpha',
      platform: '',
      hasErrors: false,
      page: 1,
      missing: null,
      alsoMissing: undefined,
    });

    expect(params.toString()).toBe(
      'from=2026-05-01T00:00:00.000Z&build=v0.6.0-alpha&hasErrors=false&page=1',
    );
  });
});

const sessionSummary = {
  sessionId: 'sample-session-aurora-001',
  player: {
    lookupId: 'player-aurora-00000000',
    displayName: 'Aurora',
    hasLinkedSteamAccount: false,
  },
  sessionNumber: 1,
  buildVersion: 'v0.6.0-alpha',
  platform: 'windows',
  startedAt: '2026-05-27T00:00:00Z',
  endedAt: '2026-05-27T00:05:00Z',
  durationSeconds: 300,
  eventCount: 10,
  killCount: 2,
  deathCount: 0,
  errorCount: 0,
  longFrameCount: 0,
  bossEventCount: 0,
  energyCollected: 24,
  firstArea: 'Cradle',
  lastArea: 'Cradle',
  areas: ['Cradle'],
};

const emptyRange = {
  from: null,
  to: null,
  generatedAt: '2026-05-27T00:00:00Z',
  timeZone: 'UTC',
};
