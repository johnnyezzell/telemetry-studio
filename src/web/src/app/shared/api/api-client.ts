import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { joinApiPath, TELEMETRY_API_CONFIG } from './api-config';
import {
  ApiVersionResponse,
  AreaPacingResponse,
  BuildRegressionResponse,
  DeathSourcesResponse,
  DiagnosticEventListResponse,
  HealthResponse,
  OverviewResponse,
  PlayerDetailResponse,
  SessionDetailResponse,
  SessionListResponse,
  SessionTimelineResponse,
} from './api-contracts';

export type QueryValue = string | number | boolean | Date | null | undefined;

export interface OverviewQuery {
  readonly [key: string]: QueryValue;
  readonly from?: string | Date | null;
  readonly to?: string | Date | null;
  readonly build?: string | null;
  readonly platform?: string | null;
}

export interface SessionQuery extends OverviewQuery {
  readonly player?: string | null;
  readonly area?: string | null;
  readonly hasDeaths?: boolean | null;
  readonly hasErrors?: boolean | null;
  readonly minDuration?: number | null;
  readonly maxDuration?: number | null;
  readonly page?: number | null;
  readonly pageSize?: number | null;
  readonly sort?: string | null;
  readonly direction?: 'asc' | 'desc' | null;
}

export interface DiagnosticQuery extends OverviewQuery {
  readonly area?: string | null;
}

export type DesignInsightQuery = DiagnosticQuery;

@Injectable({ providedIn: 'root' })
export class TelemetryApiClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(TELEMETRY_API_CONFIG);

  getHealth(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(this.url('/health'));
  }

  getVersion(): Observable<ApiVersionResponse> {
    return this.http.get<ApiVersionResponse>(this.url('/version'));
  }

  getOverview(query: OverviewQuery = {}): Observable<OverviewResponse> {
    return this.http.get<OverviewResponse>(this.url('/overview'), {
      params: buildTelemetryQueryParams(query),
    });
  }

  getSessions(query: SessionQuery = {}): Observable<SessionListResponse> {
    return this.http.get<SessionListResponse>(this.url('/sessions'), {
      params: buildTelemetryQueryParams(query),
    });
  }

  getSessionDetail(sessionId: string): Observable<SessionDetailResponse> {
    return this.http.get<SessionDetailResponse>(this.sessionUrl(sessionId));
  }

  getSessionTimeline(sessionId: string): Observable<SessionTimelineResponse> {
    return this.http.get<SessionTimelineResponse>(`${this.sessionUrl(sessionId)}/timeline`);
  }

  getPlayerDetail(playerId: string): Observable<PlayerDetailResponse> {
    return this.http.get<PlayerDetailResponse>(
      this.url(`/players/${encodeURIComponent(playerId)}`),
    );
  }

  getDiagnosticErrors(query: DiagnosticQuery = {}): Observable<DiagnosticEventListResponse> {
    return this.http.get<DiagnosticEventListResponse>(this.url('/diagnostics/errors'), {
      params: buildTelemetryQueryParams(query),
    });
  }

  getDiagnosticLongFrames(query: DiagnosticQuery = {}): Observable<DiagnosticEventListResponse> {
    return this.http.get<DiagnosticEventListResponse>(this.url('/diagnostics/long-frames'), {
      params: buildTelemetryQueryParams(query),
    });
  }

  getBuildRegressions(query: OverviewQuery = {}): Observable<BuildRegressionResponse> {
    return this.http.get<BuildRegressionResponse>(this.url('/diagnostics/build-regressions'), {
      params: buildTelemetryQueryParams(query),
    });
  }

  getAreaPacing(query: DesignInsightQuery = {}): Observable<AreaPacingResponse> {
    return this.http.get<AreaPacingResponse>(this.url('/design/area-pacing'), {
      params: buildTelemetryQueryParams(query),
    });
  }

  getDeathSources(query: DesignInsightQuery = {}): Observable<DeathSourcesResponse> {
    return this.http.get<DeathSourcesResponse>(this.url('/design/death-sources'), {
      params: buildTelemetryQueryParams(query),
    });
  }

  private url(path: string): string {
    return joinApiPath(this.config.baseUrl, path);
  }

  private sessionUrl(sessionId: string): string {
    return this.url(`/sessions/${encodeURIComponent(sessionId)}`);
  }
}

export function buildTelemetryQueryParams(query: Readonly<Record<string, QueryValue>>): HttpParams {
  return Object.entries(query).reduce((params, [key, value]) => {
    if (value === undefined || value === null || value === '') {
      return params;
    }

    const serializedValue = value instanceof Date ? value.toISOString() : String(value);
    return params.set(key, serializedValue);
  }, new HttpParams());
}
