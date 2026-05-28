namespace TelemetryStudio.Api.Analytics;

public sealed record SessionSummaryProjection(
  string SessionId,
  string UserId,
  bool HasLinkedSteamAccount,
  string PlayerDisplayName,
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
