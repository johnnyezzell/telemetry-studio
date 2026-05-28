using Microsoft.Extensions.Options;

namespace TelemetryStudio.Api.Configuration;

public sealed class TelemetryDatabaseOptionsValidator : IValidateOptions<TelemetryDatabaseOptions>
{
  public ValidateOptionsResult Validate(string? name, TelemetryDatabaseOptions options)
  {
    List<string> failures = [];

    if (string.IsNullOrWhiteSpace(options.Provider))
    {
      failures.Add("TelemetryDatabase:Provider is required.");
    }
    else if (!TelemetryDatabaseProvider.IsSupported(options.Provider))
    {
      failures.Add("TelemetryDatabase:Provider must be Sample or Postgres.");
    }

    if (
      TelemetryDatabaseProvider.IsPostgres(options.Provider)
      && string.IsNullOrWhiteSpace(options.ConnectionString)
    )
    {
      failures.Add("TelemetryDatabase:ConnectionString is required when Provider is Postgres.");
    }

    return failures.Count == 0 ? ValidateOptionsResult.Success : ValidateOptionsResult.Fail(failures);
  }
}
