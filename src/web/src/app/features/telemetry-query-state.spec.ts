import { convertToParamMap } from '@angular/router';

import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  defaultSessionFilterDraft,
  defaultTelemetryFilterDraft,
  overviewDraftToQuery,
  parseSessionFilterDraft,
  parseSessionRouteQuery,
  parseTelemetryFilterDraft,
  serializeOverviewRouteParams,
  serializeSessionRouteParams,
  sessionDraftToQuery,
  sessionFilterChips,
  telemetryFilterChips,
} from './telemetry-query-state';

describe('telemetry query state', () => {
  it('creates empty dashboard and session filter drafts', () => {
    expect(defaultTelemetryFilterDraft()).toEqual({
      from: null,
      to: null,
      build: null,
      platform: null,
    });
    expect(defaultSessionFilterDraft()).toEqual({
      from: null,
      to: null,
      build: null,
      platform: null,
      player: '',
      area: null,
      hasDeaths: null,
      hasErrors: null,
      minDuration: null,
      maxDuration: null,
    });
  });

  it('parses telemetry filter drafts from URL parameters', () => {
    const draft = parseTelemetryFilterDraft(
      convertToParamMap({
        from: '2026-05-01T00:00:00Z',
        to: '2026-05-05T00:00:00Z',
        build: ' v0.6.1-alpha ',
        platform: 'linux',
      }),
    );

    expect(draft.from).toEqual(new Date(2026, 4, 1));
    expect(draft.to).toEqual(new Date(2026, 4, 5));
    expect(draft.build).toBe('v0.6.1-alpha');
    expect(draft.platform).toBe('linux');
  });

  it('normalizes invalid or empty route values', () => {
    const sessionDraft = parseSessionFilterDraft(
      convertToParamMap({
        from: 'not-a-date',
        to: '',
        build: '   ',
        player: '   ',
        hasDeaths: 'maybe',
        hasErrors: 'false',
        minDuration: '-1',
        maxDuration: '240',
      }),
    );
    const routeQuery = parseSessionRouteQuery(
      convertToParamMap({
        page: '0',
        pageSize: 'bad',
        sort: 'player',
        direction: 'sideways',
      }),
    );

    expect(sessionDraft).toEqual({
      from: null,
      to: null,
      build: null,
      platform: null,
      player: '',
      area: null,
      hasDeaths: null,
      hasErrors: false,
      minDuration: null,
      maxDuration: 240,
    });
    expect(routeQuery.page).toBe(DEFAULT_PAGE);
    expect(routeQuery.pageSize).toBe(DEFAULT_PAGE_SIZE);
    expect(routeQuery.sort).toBe('startedAt');
    expect(routeQuery.direction).toBe('desc');
  });

  it('creates API queries and route parameters from drafts', () => {
    const overviewQuery = overviewDraftToQuery({
      from: new Date(2026, 4, 1),
      to: new Date(2026, 4, 5),
      build: 'v0.6.1-alpha',
      platform: 'linux',
    });
    const sessionQuery = sessionDraftToQuery(
      {
        from: new Date(2026, 4, 1),
        to: null,
        build: null,
        platform: 'macos',
        player: 'Citrine',
        area: 'Void Garden',
        hasDeaths: true,
        hasErrors: false,
        minDuration: 120,
        maxDuration: null,
      },
      {
        page: 2,
        pageSize: 10,
        sort: 'durationSeconds',
        direction: 'asc',
      },
    );

    expect(overviewQuery).toEqual({
      from: '2026-05-01T00:00:00.000Z',
      to: '2026-05-05T00:00:00.000Z',
      build: 'v0.6.1-alpha',
      platform: 'linux',
    });
    expect(serializeOverviewRouteParams(overviewQuery)).toEqual({
      from: '2026-05-01T00:00:00.000Z',
      to: '2026-05-05T00:00:00.000Z',
      build: 'v0.6.1-alpha',
      platform: 'linux',
    });
    expect(serializeSessionRouteParams(sessionQuery)).toEqual({
      from: '2026-05-01T00:00:00.000Z',
      platform: 'macos',
      player: 'Citrine',
      area: 'Void Garden',
      hasDeaths: true,
      hasErrors: false,
      minDuration: 120,
      page: 2,
      pageSize: 10,
      sort: 'durationSeconds',
      direction: 'asc',
    });
    expect(
      serializeOverviewRouteParams({
        from: new Date('2026-05-09T00:00:00Z'),
        to: undefined,
        build: '',
        platform: null,
      }),
    ).toEqual({
      from: '2026-05-09T00:00:00.000Z',
    });
  });

  it('builds filter chips for active dashboard and session filters', () => {
    expect(telemetryFilterChips({})).toEqual([]);
    expect(
      sessionFilterChips({
        from: '2026-05-01T00:00:00.000Z',
        to: null,
        build: 'v0.6.2-alpha',
        platform: 'editor',
        player: 'Cassiopeia',
        area: 'Titans Shadow',
        hasDeaths: false,
        hasErrors: true,
        minDuration: 120,
        maxDuration: 420,
        page: 1,
        pageSize: 50,
        sort: 'errorCount',
        direction: 'desc',
      }),
    ).toEqual([
      { label: 'from', value: '2026-05-01T00:00:00.000Z' },
      { label: 'build', value: 'v0.6.2-alpha' },
      { label: 'platform', value: 'editor' },
      { label: 'player', value: 'Cassiopeia' },
      { label: 'area', value: 'Titans Shadow' },
      { label: 'deaths', value: 'no' },
      { label: 'errors', value: 'yes' },
      { label: 'min', value: '120s' },
      { label: 'max', value: '420s' },
      { label: 'sort', value: 'errorCount desc' },
      { label: 'pageSize', value: '50' },
    ]);
  });

  it('parses complete session route state', () => {
    const routeQuery = parseSessionRouteQuery(
      convertToParamMap({
        from: '2026-05-01T00:00:00Z',
        to: '2026-05-05T00:00:00Z',
        build: 'v0.6.2-alpha',
        platform: 'editor',
        player: 'Cassiopeia',
        area: 'Titans Shadow',
        hasDeaths: 'true',
        hasErrors: 'false',
        minDuration: '120',
        maxDuration: '480',
        page: '3',
        pageSize: '50',
        sort: 'killCount',
        direction: 'asc',
      }),
    );

    expect(routeQuery).toEqual({
      from: '2026-05-01T00:00:00.000Z',
      to: '2026-05-05T00:00:00.000Z',
      build: 'v0.6.2-alpha',
      platform: 'editor',
      player: 'Cassiopeia',
      area: 'Titans Shadow',
      hasDeaths: true,
      hasErrors: false,
      minDuration: 120,
      maxDuration: 480,
      page: 3,
      pageSize: 50,
      sort: 'killCount',
      direction: 'asc',
    });
  });
});
