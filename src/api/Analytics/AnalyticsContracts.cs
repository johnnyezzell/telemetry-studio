namespace TelemetryStudio.Api.Analytics;

public sealed record ApiVersionResponse(string Service, string Version, string Environment, DateTimeOffset GeneratedAt);

public sealed record DateRangeResponse(DateTimeOffset? From, DateTimeOffset? To, DateTimeOffset GeneratedAt, string TimeZone);

public sealed record OverviewResponse(
  DateRangeResponse Range,
  OverviewTotalsResponse Totals,
  IReadOnlyList<OverviewBreakdownResponse> Builds,
  IReadOnlyList<OverviewBreakdownResponse> Platforms,
  IReadOnlyList<OverviewAreaResponse> Areas,
  IReadOnlyList<AttentionSignalResponse> Attention
);

public sealed record OverviewTotalsResponse(
  int SessionCount,
  int PlayerCount,
  int EventCount,
  int KillCount,
  int DeathCount,
  int ErrorCount,
  int LongFrameCount,
  int BossEventCount,
  decimal EnergyCollected,
  double AverageDurationSeconds
);

public sealed record OverviewBreakdownResponse(string Key, int SessionCount, int EventCount);

public sealed record OverviewAreaResponse(
  string Area,
  int SessionCount,
  int EventCount,
  int DeathCount,
  int ErrorCount,
  int LongFrameCount,
  double AverageCompletionSeconds
);

public sealed record AttentionSignalResponse(string Kind, string Label, int Count);

public sealed record SessionListResponse(int Page, int PageSize, int TotalCount, IReadOnlyList<SessionSummaryResponse> Items);

public sealed record SessionSummaryResponse(
  string SessionId,
  PlayerIdentityResponse Player,
  int SessionNumber,
  string BuildVersion,
  string Platform,
  DateTimeOffset StartedAt,
  DateTimeOffset EndedAt,
  int DurationSeconds,
  int EventCount,
  int KillCount,
  int DeathCount,
  int ErrorCount,
  int LongFrameCount,
  int BossEventCount,
  decimal EnergyCollected,
  string? FirstArea,
  string? LastArea,
  IReadOnlyList<string> Areas
);

public sealed record PlayerIdentityResponse(string LookupId, string DisplayName, bool HasLinkedSteamAccount);

public sealed record PlayerDetailResponse(
  PlayerIdentityResponse Player,
  int SessionCount,
  int TotalPlaytimeSeconds,
  DateTimeOffset LastPlayedAt,
  int KillCount,
  int DeathCount,
  int ErrorCount,
  int LongFrameCount,
  IReadOnlyList<OverviewBreakdownResponse> Builds,
  IReadOnlyList<OverviewBreakdownResponse> Platforms,
  IReadOnlyList<PlayerAnomalyResponse> RecentAnomalies,
  IReadOnlyList<SessionSummaryResponse> Sessions,
  PlayerIdentifierPolicyResponse IdentifierPolicy
);

public sealed record PlayerAnomalyResponse(
  string Kind,
  string Label,
  string SessionId,
  long SequenceId,
  DateTimeOffset Timestamp,
  string? Area
);

public sealed record PlayerIdentifierPolicyResponse(
  bool RawIdentifierAvailable,
  string? RawIdentifier,
  string Message
);

public sealed record SessionDetailResponse(
  SessionSummaryResponse Summary,
  IReadOnlyList<AreaSegmentResponse> AreaSegments,
  IReadOnlyList<TimelineEventResponse> NotableEvents
);

public sealed record AreaSegmentResponse(
  string Area,
  DateTimeOffset StartedAt,
  DateTimeOffset EndedAt,
  int DurationSeconds,
  int EventCount,
  int KillCount,
  int DeathCount,
  int ErrorCount,
  int LongFrameCount
);

public sealed record SessionTimelineResponse(string SessionId, IReadOnlyList<TimelineEventResponse> Events);

public sealed record TimelineEventResponse(
  long SequenceId,
  DateTimeOffset Timestamp,
  int ElapsedSeconds,
  string EventId,
  string Category,
  string? Area,
  decimal? Value,
  string Label,
  IReadOnlyDictionary<string, string> Metadata
);

public sealed record DiagnosticEventListResponse(
  DateRangeResponse Range,
  int TotalCount,
  IReadOnlyList<DiagnosticEventResponse> Items
);

public sealed record DiagnosticEventResponse(
  long SequenceId,
  string SessionId,
  PlayerIdentityResponse Player,
  string BuildVersion,
  string Platform,
  DateTimeOffset Timestamp,
  string EventId,
  string? Area,
  decimal? Value,
  string Severity,
  string Label,
  string TimelineAnchor,
  IReadOnlyDictionary<string, string> Metadata
);

public sealed record BuildRegressionResponse(
  DateRangeResponse Range,
  IReadOnlyList<BuildRegressionRowResponse> Builds
);

public sealed record BuildRegressionRowResponse(
  string BuildVersion,
  int SessionCount,
  int ErrorCount,
  int LongFrameCount,
  int DeathCount,
  double AverageDurationSeconds,
  int ErrorDelta,
  int LongFrameDelta,
  int DeathDelta,
  double AverageDurationDeltaSeconds
);

public sealed record AreaPacingResponse(
  DateRangeResponse Range,
  IReadOnlyList<AreaPacingRowResponse> Areas,
  IReadOnlyList<DropOffIndicatorResponse> DropOffs
);

public sealed record AreaPacingRowResponse(
  string Area,
  int SessionCount,
  int CompletionCount,
  double AverageCompletionSeconds,
  double AverageSegmentSeconds,
  int DeathCount,
  int ErrorCount,
  int LongFrameCount
);

public sealed record DropOffIndicatorResponse(
  string Area,
  int SessionCount,
  int EndedHereCount,
  double DropOffRate
);

public sealed record DeathSourcesResponse(
  DateRangeResponse Range,
  IReadOnlyList<DeathSourceRowResponse> DeathSources,
  IReadOnlyList<EnemyKillRowResponse> EnemyKills,
  IReadOnlyList<BossSummaryRowResponse> Bosses
);

public sealed record DeathSourceRowResponse(string Source, int DeathCount, int SessionCount);

public sealed record EnemyKillRowResponse(string EnemyType, int KillCount, decimal EnergyDropped);

public sealed record BossSummaryRowResponse(
  string BossName,
  int EventCount,
  int DefeatedCount,
  double AverageDefeatSeconds,
  decimal DamageTotal
);
