namespace TelemetryStudio.Api.Analytics;

public sealed record TelemetryEventRecord(
  long SequenceId,
  string UserId,
  string? SteamId,
  string SessionId,
  int SessionNumber,
  string BuildVersion,
  string Platform,
  DateTimeOffset ClientTimestamp,
  DateTimeOffset ServerTimestamp,
  string EventId,
  string? Area,
  decimal? Value,
  IReadOnlyDictionary<string, string> Metadata
);
