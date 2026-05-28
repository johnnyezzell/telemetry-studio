namespace TelemetryStudio.Api.Endpoints;

internal static partial class TelemetryEndpointLog
{
  [LoggerMessage(
    EventId = 3001,
    Level = LogLevel.Information,
    Message = "Overview returned {SessionCount} sessions."
  )]
  public static partial void OverviewReturned(ILogger logger, int sessionCount);

  [LoggerMessage(
    EventId = 3002,
    Level = LogLevel.Information,
    Message = "Session search returned {SessionCount} sessions."
  )]
  public static partial void SessionsReturned(ILogger logger, int sessionCount);

  [LoggerMessage(
    EventId = 3003,
    Level = LogLevel.Information,
    Message = "Session detail returned {EventCount} events."
  )]
  public static partial void SessionDetailReturned(ILogger logger, int eventCount);

  [LoggerMessage(
    EventId = 3004,
    Level = LogLevel.Information,
    Message = "Session timeline returned {EventCount} events."
  )]
  public static partial void SessionTimelineReturned(ILogger logger, int eventCount);

  [LoggerMessage(
    EventId = 3005,
    Level = LogLevel.Information,
    Message = "Player detail returned {SessionCount} sessions."
  )]
  public static partial void PlayerDetailReturned(ILogger logger, int sessionCount);

  [LoggerMessage(
    EventId = 3006,
    Level = LogLevel.Information,
    Message = "Diagnostics {DiagnosticKind} returned {EventCount} events."
  )]
  public static partial void DiagnosticsReturned(ILogger logger, string diagnosticKind, int eventCount);

  [LoggerMessage(
    EventId = 3007,
    Level = LogLevel.Information,
    Message = "Build regressions returned {BuildCount} builds."
  )]
  public static partial void BuildRegressionsReturned(ILogger logger, int buildCount);

  [LoggerMessage(
    EventId = 3008,
    Level = LogLevel.Information,
    Message = "Design insight {InsightKind} returned {RowCount} rows."
  )]
  public static partial void DesignInsightsReturned(ILogger logger, string insightKind, int rowCount);
}
