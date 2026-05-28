namespace TelemetryStudio.Api.Configuration;

public sealed class TelemetryDatabaseOptions
{
  public const string SectionName = "TelemetryDatabase";

  public string Provider { get; init; } = TelemetryDatabaseProvider.Sample;

  public string? ConnectionString { get; init; }
}
