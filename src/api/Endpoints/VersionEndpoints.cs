using TelemetryStudio.Api.Analytics;

namespace TelemetryStudio.Api.Endpoints;

public static class VersionEndpoints
{
  public static IEndpointRouteBuilder MapTelemetryVersion(this IEndpointRouteBuilder endpoints)
  {
    endpoints
      .MapGet("/api/version", GetVersion)
      .WithName("GetTelemetryStudioVersion")
      .WithTags("Health")
      .Produces<ApiVersionResponse>()
      .WithOpenApi();

    return endpoints;
  }

  private static IResult GetVersion(IHostEnvironment environment, TimeProvider timeProvider)
  {
    string version = typeof(Program).Assembly.GetName().Version!.ToString();

    return Results.Ok(new ApiVersionResponse(
      "Telemetry Studio API",
      version,
      environment.EnvironmentName,
      timeProvider.GetUtcNow()
    ));
  }
}
