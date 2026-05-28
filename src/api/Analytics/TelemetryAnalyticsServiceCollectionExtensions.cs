using Microsoft.Extensions.Options;
using TelemetryStudio.Api.Configuration;

namespace TelemetryStudio.Api.Analytics;

public static class TelemetryAnalyticsServiceCollectionExtensions
{
  public static IServiceCollection AddTelemetryAnalytics(
    this IServiceCollection services,
    IConfiguration configuration
  )
  {
    services
      .AddOptions<TelemetryDatabaseOptions>()
      .Bind(configuration.GetSection(TelemetryDatabaseOptions.SectionName))
      .ValidateOnStart();
    services.AddSingleton<IValidateOptions<TelemetryDatabaseOptions>, TelemetryDatabaseOptionsValidator>();
    services.AddSingleton(TimeProvider.System);
    services.AddSingleton<ITelemetryReadStore, SampleTelemetryReadStore>();
    services.AddScoped<ITelemetryAnalyticsService, TelemetryAnalyticsService>();

    return services;
  }
}
