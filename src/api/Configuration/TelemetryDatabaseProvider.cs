namespace TelemetryStudio.Api.Configuration;

public static class TelemetryDatabaseProvider
{
  public const string Sample = "Sample";
  public const string Postgres = "Postgres";

  public static bool IsSupported(string provider)
  {
    return string.Equals(provider, Sample, StringComparison.OrdinalIgnoreCase)
      || string.Equals(provider, Postgres, StringComparison.OrdinalIgnoreCase);
  }

  public static bool IsPostgres(string provider)
  {
    return string.Equals(provider, Postgres, StringComparison.OrdinalIgnoreCase);
  }
}
