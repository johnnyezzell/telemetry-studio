namespace TelemetryStudio.Api.Analytics;

public sealed class SampleTelemetryReadStore : ITelemetryReadStore
{
  public ValueTask<IReadOnlyList<TelemetryEventRecord>> GetEventsAsync(CancellationToken cancellationToken)
  {
    cancellationToken.ThrowIfCancellationRequested();

    return ValueTask.FromResult(SampleTelemetryEvents.Events);
  }
}
