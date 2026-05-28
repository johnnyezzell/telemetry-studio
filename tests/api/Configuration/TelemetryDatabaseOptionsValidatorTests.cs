using Microsoft.Extensions.Options;
using TelemetryStudio.Api.Configuration;

namespace TelemetryStudio.Api.Tests.Configuration;

public sealed class TelemetryDatabaseOptionsValidatorTests
{
  [Fact]
  public void ValidateAcceptsSampleProviderWithoutConnectionString()
  {
    TelemetryDatabaseOptionsValidator validator = new();

    ValidateOptionsResult result = validator.Validate(
      null,
      new TelemetryDatabaseOptions { Provider = "Sample", ConnectionString = "" }
    );

    Assert.False(result.Failed);
    Assert.True(TelemetryDatabaseProvider.IsSupported("sample"));
    Assert.False(TelemetryDatabaseProvider.IsPostgres("sample"));
  }

  [Fact]
  public void ValidateAcceptsPostgresProviderWithConnectionString()
  {
    TelemetryDatabaseOptionsValidator validator = new();

    ValidateOptionsResult result = validator.Validate(
      null,
      new TelemetryDatabaseOptions
      {
        Provider = "Postgres",
        ConnectionString = "Host=localhost;Database=telemetry;Username=reader;Password=local-only"
      }
    );

    Assert.False(result.Failed);
    Assert.True(TelemetryDatabaseProvider.IsSupported("Postgres"));
    Assert.True(TelemetryDatabaseProvider.IsPostgres("POSTGRES"));
  }

  [Fact]
  public void ValidateRejectsMissingProvider()
  {
    TelemetryDatabaseOptionsValidator validator = new();

    ValidateOptionsResult result = validator.Validate(null, new TelemetryDatabaseOptions { Provider = " " });

    Assert.True(result.Failed);
    Assert.Contains("TelemetryDatabase:Provider is required.", result.Failures);
  }

  [Fact]
  public void ValidateRejectsUnsupportedProvider()
  {
    TelemetryDatabaseOptionsValidator validator = new();

    ValidateOptionsResult result = validator.Validate(null, new TelemetryDatabaseOptions { Provider = "Sqlite" });

    Assert.True(result.Failed);
    Assert.Contains("TelemetryDatabase:Provider must be Sample or Postgres.", result.Failures);
    Assert.False(TelemetryDatabaseProvider.IsSupported("Sqlite"));
  }

  [Fact]
  public void ValidateRejectsPostgresProviderWithoutConnectionString()
  {
    TelemetryDatabaseOptionsValidator validator = new();

    ValidateOptionsResult result = validator.Validate(
      null,
      new TelemetryDatabaseOptions { Provider = "Postgres", ConnectionString = "" }
    );

    Assert.True(result.Failed);
    Assert.Contains(
      "TelemetryDatabase:ConnectionString is required when Provider is Postgres.",
      result.Failures
    );
  }
}
