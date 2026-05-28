using TelemetryStudio.Api.Health;

namespace TelemetryStudio.Api.Tests;

public sealed class HealthStatusProviderTests
{
  [Fact]
  public void GetStatusReturnsTelemetryStudioHealth()
  {
    HealthStatusProvider provider = new();

    HealthResponse response = provider.GetStatus();

    Assert.Equal("ok", response.Status);
    Assert.Equal("Telemetry Studio API", response.Service);
  }
}
