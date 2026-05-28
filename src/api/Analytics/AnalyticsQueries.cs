namespace TelemetryStudio.Api.Analytics;

public sealed record AnalyticsFilter(
  DateTimeOffset? From,
  DateTimeOffset? To,
  string? BuildVersion,
  string? Platform
);

public sealed record SessionSearchQuery(
  AnalyticsFilter Filter,
  string? Player,
  string? Area,
  bool? HasDeaths,
  bool? HasErrors,
  int? MinDurationSeconds,
  int? MaxDurationSeconds,
  int Page,
  int PageSize,
  SessionSortField SortField,
  SortDirection SortDirection
);

public sealed record DiagnosticQuery(AnalyticsFilter Filter, string? Area);

public sealed record DesignInsightQuery(AnalyticsFilter Filter, string? Area);

public enum SessionSortField
{
  StartedAt,
  DurationSeconds,
  EventCount,
  KillCount,
  DeathCount,
  ErrorCount
}

public enum SortDirection
{
  Ascending,
  Descending
}

public sealed record ParsedQuery<T>(T? Value, IReadOnlyDictionary<string, string[]> Errors)
{
  public bool IsValid => Errors.Count == 0;
}
