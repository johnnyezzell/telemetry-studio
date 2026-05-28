namespace TelemetryStudio.Api.Analytics;

public interface ITelemetryReadStore
{
  ValueTask<IReadOnlyList<TelemetryEventRecord>> GetEventsAsync(CancellationToken cancellationToken);
}
