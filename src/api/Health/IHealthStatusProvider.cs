namespace TelemetryStudio.Api.Health;

public interface IHealthStatusProvider
{
  HealthResponse GetStatus();
}
