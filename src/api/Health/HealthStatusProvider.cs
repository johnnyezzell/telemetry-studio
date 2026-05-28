namespace TelemetryStudio.Api.Health;

public sealed class HealthStatusProvider : IHealthStatusProvider
{
  public HealthResponse GetStatus()
  {
    return new HealthResponse("ok", "Telemetry Studio API");
  }
}
