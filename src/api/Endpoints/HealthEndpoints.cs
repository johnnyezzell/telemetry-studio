using TelemetryStudio.Api.Health;

namespace TelemetryStudio.Api.Endpoints;

public static class HealthEndpoints
{
  public static IEndpointRouteBuilder MapTelemetryHealth(this IEndpointRouteBuilder endpoints)
  {
    endpoints
      .MapGet("/api/health", (IHealthStatusProvider healthStatus) => Results.Ok(healthStatus.GetStatus()))
      .WithName("GetTelemetryStudioHealth")
      .WithTags("Health")
      .Produces<HealthResponse>()
      .WithOpenApi();

    return endpoints;
  }
}
