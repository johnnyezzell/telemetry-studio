export interface ApiVersionResponse {
  readonly service: string;
  readonly version: string;
  readonly environment: string;
  readonly generatedAt: string;
}

export interface HealthResponse {
  readonly status: string;
  readonly service: string;
}

export interface DateRangeResponse {
  readonly from: string | null;
  readonly to: string | null;
  readonly generatedAt: string;
  readonly timeZone: string;
}

export interface OverviewResponse {
  readonly range: DateRangeResponse;
  readonly totals: OverviewTotalsResponse;
  readonly builds: readonly OverviewBreakdownResponse[];
  readonly platforms: readonly OverviewBreakdownResponse[];
  readonly areas: readonly OverviewAreaResponse[];
  readonly attention: readonly AttentionSignalResponse[];
}

export interface OverviewTotalsResponse {
  readonly sessionCount: number;
  readonly playerCount: number;
  readonly eventCount: number;
  readonly killCount: number;
  readonly deathCount: number;
  readonly errorCount: number;
  readonly longFrameCount: number;
  readonly bossEventCount: number;
  readonly energyCollected: number;
  readonly averageDurationSeconds: number;
}

export interface OverviewBreakdownResponse {
  readonly key: string;
  readonly sessionCount: number;
  readonly eventCount: number;
}

export interface OverviewAreaResponse {
  readonly area: string;
  readonly sessionCount: number;
  readonly eventCount: number;
  readonly deathCount: number;
  readonly errorCount: number;
  readonly longFrameCount: number;
  readonly averageCompletionSeconds: number;
}

export interface AttentionSignalResponse {
  readonly kind: string;
  readonly label: string;
  readonly count: number;
}

export interface SessionListResponse {
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly items: readonly SessionSummaryResponse[];
}

export interface SessionSummaryResponse {
  readonly sessionId: string;
  readonly player: PlayerIdentityResponse;
  readonly sessionNumber: number;
  readonly buildVersion: string;
  readonly platform: string;
  readonly startedAt: string;
  readonly endedAt: string;
  readonly durationSeconds: number;
  readonly eventCount: number;
  readonly killCount: number;
  readonly deathCount: number;
  readonly errorCount: number;
  readonly longFrameCount: number;
  readonly bossEventCount: number;
  readonly energyCollected: number;
  readonly firstArea: string | null;
  readonly lastArea: string | null;
  readonly areas: readonly string[];
}

export interface PlayerIdentityResponse {
  readonly lookupId: string;
  readonly displayName: string;
  readonly hasLinkedSteamAccount: boolean;
}

export interface PlayerDetailResponse {
  readonly player: PlayerIdentityResponse;
  readonly sessionCount: number;
  readonly totalPlaytimeSeconds: number;
  readonly lastPlayedAt: string;
  readonly killCount: number;
  readonly deathCount: number;
  readonly errorCount: number;
  readonly longFrameCount: number;
  readonly builds: readonly OverviewBreakdownResponse[];
  readonly platforms: readonly OverviewBreakdownResponse[];
  readonly recentAnomalies: readonly PlayerAnomalyResponse[];
  readonly sessions: readonly SessionSummaryResponse[];
  readonly identifierPolicy: PlayerIdentifierPolicyResponse;
}

export interface PlayerAnomalyResponse {
  readonly kind: string;
  readonly label: string;
  readonly sessionId: string;
  readonly sequenceId: number;
  readonly timestamp: string;
  readonly area: string | null;
}

export interface PlayerIdentifierPolicyResponse {
  readonly rawIdentifierAvailable: boolean;
  readonly rawIdentifier: string | null;
  readonly message: string;
}

export interface SessionDetailResponse {
  readonly summary: SessionSummaryResponse;
  readonly areaSegments: readonly AreaSegmentResponse[];
  readonly notableEvents: readonly TimelineEventResponse[];
}

export interface AreaSegmentResponse {
  readonly area: string;
  readonly startedAt: string;
  readonly endedAt: string;
  readonly durationSeconds: number;
  readonly eventCount: number;
  readonly killCount: number;
  readonly deathCount: number;
  readonly errorCount: number;
  readonly longFrameCount: number;
}

export interface SessionTimelineResponse {
  readonly sessionId: string;
  readonly events: readonly TimelineEventResponse[];
}

export type TimelineEventCategory =
  | 'lifecycle'
  | 'area'
  | 'encounter'
  | 'combat'
  | 'death'
  | 'boss'
  | 'error'
  | 'performance';

export interface TimelineEventResponse {
  readonly sequenceId: number;
  readonly timestamp: string;
  readonly elapsedSeconds: number;
  readonly eventId: string;
  readonly category: TimelineEventCategory;
  readonly area: string | null;
  readonly value: number | null;
  readonly label: string;
  readonly metadata: Readonly<Record<string, string>>;
}

export interface DiagnosticEventListResponse {
  readonly range: DateRangeResponse;
  readonly totalCount: number;
  readonly items: readonly DiagnosticEventResponse[];
}

export interface DiagnosticEventResponse {
  readonly sequenceId: number;
  readonly sessionId: string;
  readonly player: PlayerIdentityResponse;
  readonly buildVersion: string;
  readonly platform: string;
  readonly timestamp: string;
  readonly eventId: string;
  readonly area: string | null;
  readonly value: number | null;
  readonly severity: string;
  readonly label: string;
  readonly timelineAnchor: string;
  readonly metadata: Readonly<Record<string, string>>;
}

export interface BuildRegressionResponse {
  readonly range: DateRangeResponse;
  readonly builds: readonly BuildRegressionRowResponse[];
}

export interface BuildRegressionRowResponse {
  readonly buildVersion: string;
  readonly sessionCount: number;
  readonly errorCount: number;
  readonly longFrameCount: number;
  readonly deathCount: number;
  readonly averageDurationSeconds: number;
  readonly errorDelta: number;
  readonly longFrameDelta: number;
  readonly deathDelta: number;
  readonly averageDurationDeltaSeconds: number;
}

export interface AreaPacingResponse {
  readonly range: DateRangeResponse;
  readonly areas: readonly AreaPacingRowResponse[];
  readonly dropOffs: readonly DropOffIndicatorResponse[];
}

export interface AreaPacingRowResponse {
  readonly area: string;
  readonly sessionCount: number;
  readonly completionCount: number;
  readonly averageCompletionSeconds: number;
  readonly averageSegmentSeconds: number;
  readonly deathCount: number;
  readonly errorCount: number;
  readonly longFrameCount: number;
}

export interface DropOffIndicatorResponse {
  readonly area: string;
  readonly sessionCount: number;
  readonly endedHereCount: number;
  readonly dropOffRate: number;
}

export interface DeathSourcesResponse {
  readonly range: DateRangeResponse;
  readonly deathSources: readonly DeathSourceRowResponse[];
  readonly enemyKills: readonly EnemyKillRowResponse[];
  readonly bosses: readonly BossSummaryRowResponse[];
}

export interface DeathSourceRowResponse {
  readonly source: string;
  readonly deathCount: number;
  readonly sessionCount: number;
}

export interface EnemyKillRowResponse {
  readonly enemyType: string;
  readonly killCount: number;
  readonly energyDropped: number;
}

export interface BossSummaryRowResponse {
  readonly bossName: string;
  readonly eventCount: number;
  readonly defeatedCount: number;
  readonly averageDefeatSeconds: number;
  readonly damageTotal: number;
}
