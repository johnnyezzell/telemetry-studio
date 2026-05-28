using TelemetryStudio.Api.Analytics;

namespace TelemetryStudio.Api.Tests.Analytics;

public sealed class SampleTelemetryReadStoreTests
{
  [Fact]
  public async Task GetEventsAsyncReturnsDeterministicSampleEvents()
  {
    SampleTelemetryReadStore store = new();

    IReadOnlyList<TelemetryEventRecord> events = await store.GetEventsAsync(CancellationToken.None);

    Assert.Equal(48, events.Count);
    Assert.Equal("sample-session-aurora-001", events[0].SessionId);
    Assert.Equal(events[0].ClientTimestamp.AddSeconds(1), events[0].ServerTimestamp);
    Assert.Equal("sample-session-draco-004", events[^1].SessionId);
  }

  [Fact]
  public async Task GetEventsAsyncHonorsCancellation()
  {
    SampleTelemetryReadStore store = new();
    using CancellationTokenSource source = new();
    await source.CancelAsync();

    await Assert.ThrowsAsync<OperationCanceledException>(async () =>
    {
      await store.GetEventsAsync(source.Token);
    });
  }
}
