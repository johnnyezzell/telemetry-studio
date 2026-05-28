namespace TelemetryStudio.Api.Health;

public static class HealthServiceCollectionExtensions
{
  public static IServiceCollection AddTelemetryStudioHealth(this IServiceCollection services)
  {
    services.AddSingleton<IHealthStatusProvider, HealthStatusProvider>();

    return services;
  }
}
