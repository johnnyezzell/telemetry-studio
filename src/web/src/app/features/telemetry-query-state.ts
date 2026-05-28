import { ParamMap } from '@angular/router';

import { OverviewQuery, SessionQuery } from '../shared/api/api-client';
import { FilterChip } from '../shared/ui/filter-bar/filter-bar';

export type SessionSortField =
  | 'startedAt'
  | 'durationSeconds'
  | 'eventCount'
  | 'killCount'
  | 'deathCount'
  | 'errorCount';

export type SessionSortDirection = 'asc' | 'desc';

export interface TelemetryFilterDraft {
  from: Date | null;
  to: Date | null;
  build: string | null;
  platform: string | null;
}

export interface OverviewRouteQuery extends OverviewQuery {
  readonly from?: string | null;
  readonly to?: string | null;
  readonly build?: string | null;
  readonly platform?: string | null;
}

export interface SessionFilterDraft extends TelemetryFilterDraft {
  player: string;
  area: string | null;
  hasDeaths: boolean | null;
  hasErrors: boolean | null;
  minDuration: number | null;
  maxDuration: number | null;
}

export interface SessionRouteQuery extends SessionQuery {
  readonly from?: string | null;
  readonly to?: string | null;
  readonly build?: string | null;
  readonly platform?: string | null;
  readonly player?: string | null;
  readonly area?: string | null;
  readonly hasDeaths?: boolean | null;
  readonly hasErrors?: boolean | null;
  readonly minDuration?: number | null;
  readonly maxDuration?: number | null;
  readonly page: number;
  readonly pageSize: number;
  readonly sort: SessionSortField;
  readonly direction: SessionSortDirection;
}

export type RouteQueryParams = Record<string, string | number | boolean>;

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 25;
export const DEFAULT_SESSION_SORT: SessionSortField = 'startedAt';
export const DEFAULT_SESSION_DIRECTION: SessionSortDirection = 'desc';

const SESSION_SORT_FIELDS: readonly SessionSortField[] = [
  'startedAt',
  'durationSeconds',
  'eventCount',
  'killCount',
  'deathCount',
  'errorCount',
];

export function defaultTelemetryFilterDraft(): TelemetryFilterDraft {
  return {
    from: null,
    to: null,
    build: null,
    platform: null,
  };
}

export function defaultSessionFilterDraft(): SessionFilterDraft {
  return {
    ...defaultTelemetryFilterDraft(),
    player: '',
    area: null,
    hasDeaths: null,
    hasErrors: null,
    minDuration: null,
    maxDuration: null,
  };
}

export function parseTelemetryFilterDraft(paramMap: ParamMap): TelemetryFilterDraft {
  return {
    from: parseRouteDate(paramMap.get('from')),
    to: parseRouteDate(paramMap.get('to')),
    build: normalizeText(paramMap.get('build')),
    platform: normalizeText(paramMap.get('platform')),
  };
}

export function parseSessionFilterDraft(paramMap: ParamMap): SessionFilterDraft {
  return {
    ...parseTelemetryFilterDraft(paramMap),
    player: normalizeText(paramMap.get('player')) ?? '',
    area: normalizeText(paramMap.get('area')),
    hasDeaths: parseBoolean(paramMap.get('hasDeaths')),
    hasErrors: parseBoolean(paramMap.get('hasErrors')),
    minDuration: parseNonNegativeNumber(paramMap.get('minDuration')),
    maxDuration: parseNonNegativeNumber(paramMap.get('maxDuration')),
  };
}

export function overviewDraftToQuery(draft: TelemetryFilterDraft): OverviewRouteQuery {
  return {
    from: serializeRouteDate(draft.from),
    to: serializeRouteDate(draft.to),
    build: draft.build,
    platform: draft.platform,
  };
}

export function parseSessionRouteQuery(paramMap: ParamMap): SessionRouteQuery {
  return {
    ...sessionDraftToQuery(parseSessionFilterDraft(paramMap), {
      page: parsePositiveInteger(paramMap.get('page'), DEFAULT_PAGE),
      pageSize: parsePositiveInteger(paramMap.get('pageSize'), DEFAULT_PAGE_SIZE),
      sort: parseSessionSort(paramMap.get('sort')),
      direction: parseSessionDirection(paramMap.get('direction')),
    }),
  };
}

export function sessionDraftToQuery(
  draft: SessionFilterDraft,
  state: Pick<SessionRouteQuery, 'page' | 'pageSize' | 'sort' | 'direction'>,
): SessionRouteQuery {
  return {
    ...overviewDraftToQuery(draft),
    player: normalizeText(draft.player),
    area: draft.area,
    hasDeaths: draft.hasDeaths,
    hasErrors: draft.hasErrors,
    minDuration: draft.minDuration,
    maxDuration: draft.maxDuration,
    page: state.page,
    pageSize: state.pageSize,
    sort: state.sort,
    direction: state.direction,
  };
}

export function serializeOverviewRouteParams(query: OverviewQuery): RouteQueryParams {
  const params: RouteQueryParams = {};

  addOptional(params, 'from', serializeQueryValue(query.from));
  addOptional(params, 'to', serializeQueryValue(query.to));
  addOptional(params, 'build', serializeQueryValue(query.build));
  addOptional(params, 'platform', serializeQueryValue(query.platform));

  return params;
}

export function serializeSessionRouteParams(query: SessionRouteQuery): RouteQueryParams {
  const params = serializeOverviewRouteParams(query);

  addOptional(params, 'player', query.player);
  addOptional(params, 'area', query.area);
  addOptional(params, 'hasDeaths', query.hasDeaths);
  addOptional(params, 'hasErrors', query.hasErrors);
  addOptional(params, 'minDuration', query.minDuration);
  addOptional(params, 'maxDuration', query.maxDuration);
  params['page'] = query.page;
  params['pageSize'] = query.pageSize;
  params['sort'] = query.sort;
  params['direction'] = query.direction;

  return params;
}

export function telemetryFilterChips(query: OverviewQuery): readonly FilterChip[] {
  const chips: FilterChip[] = [];

  addChip(chips, 'from', serializeQueryValue(query.from));
  addChip(chips, 'to', serializeQueryValue(query.to));
  addChip(chips, 'build', serializeQueryValue(query.build));
  addChip(chips, 'platform', serializeQueryValue(query.platform));

  return chips;
}

export function sessionFilterChips(query: SessionRouteQuery): readonly FilterChip[] {
  const chips = [...telemetryFilterChips(query)];

  addChip(chips, 'player', query.player);
  addChip(chips, 'area', query.area);
  addChip(chips, 'deaths', formatBooleanFilter(query.hasDeaths));
  addChip(chips, 'errors', formatBooleanFilter(query.hasErrors));
  addChip(
    chips,
    'min',
    query.minDuration === null || query.minDuration === undefined ? null : `${query.minDuration}s`,
  );
  addChip(
    chips,
    'max',
    query.maxDuration === null || query.maxDuration === undefined ? null : `${query.maxDuration}s`,
  );
  chips.push({ label: 'sort', value: `${query.sort} ${query.direction}` });
  chips.push({ label: 'pageSize', value: `${query.pageSize}` });

  return chips;
}

function parseRouteDate(value: string | null): Date | null {
  if (value === null || value.trim().length === 0) {
    return null;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.valueOf())) {
    return null;
  }

  return new Date(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate());
}

function serializeRouteDate(value: Date | null): string | null {
  if (value === null) {
    return null;
  }

  return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate())).toISOString();
}

function normalizeText(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const trimmedValue = value.trim();
  return trimmedValue.length === 0 ? null : trimmedValue;
}

function parseBoolean(value: string | null): boolean | null {
  if (value === null) {
    return null;
  }

  if (value === 'true') {
    return true;
  }

  return value === 'false' ? false : null;
}

function parseNonNegativeNumber(value: string | null): number | null {
  if (value === null) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parsePositiveInteger(value: string | null, fallback: number): number {
  if (value === null) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function parseSessionSort(value: string | null): SessionSortField {
  return SESSION_SORT_FIELDS.includes(value as SessionSortField)
    ? (value as SessionSortField)
    : DEFAULT_SESSION_SORT;
}

function parseSessionDirection(value: string | null): SessionSortDirection {
  return value === 'asc' ? 'asc' : DEFAULT_SESSION_DIRECTION;
}

function serializeQueryValue(value: string | Date | null | undefined): string | null {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === 'string') {
    return normalizeText(value);
  }

  if (value === null) {
    return null;
  }

  return null;
}

function addOptional(
  params: RouteQueryParams,
  key: string,
  value: string | number | boolean | null | undefined,
): void {
  if (value !== null && value !== undefined && value !== '') {
    params[key] = value;
  }
}

function addChip(chips: FilterChip[], label: string, value: string | null | undefined): void {
  if (value !== null && value !== undefined) {
    chips.push({ label, value });
  }
}

function formatBooleanFilter(value: boolean | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  return value ? 'yes' : 'no';
}
