namespace TelemetryStudio.Api.Tests.Database;

public sealed class TelemetryDatabaseArtifactTests : IClassFixture<TelemetryDatabaseFixture>
{
  private readonly TelemetryDatabaseFixture fixture;

  public TelemetryDatabaseArtifactTests(TelemetryDatabaseFixture fixture)
  {
    this.fixture = fixture;
  }

  [Fact]
  public void MigrationCreatesTelemetryTableColumnsAndViews()
  {
    string[] requiredFragments =
    [
      "CREATE TABLE IF NOT EXISTS public.telemetry_events",
      "user_id TEXT NOT NULL",
      "steam_id TEXT NULL",
      "session_id TEXT NOT NULL",
      "session_num INTEGER NOT NULL",
      "build_version TEXT NOT NULL",
      "platform TEXT NOT NULL",
      "client_ts TIMESTAMPTZ NOT NULL",
      "server_ts TIMESTAMPTZ NOT NULL",
      "event_id TEXT NOT NULL",
      "area TEXT NULL",
      "value NUMERIC(12, 3) NULL",
      "metadata JSONB NOT NULL",
      "CREATE OR REPLACE VIEW public.v_session_summary",
      "CREATE OR REPLACE VIEW public.v_balance_per_area",
      "CREATE OR REPLACE VIEW public.v_kill_breakdown",
      "CREATE OR REPLACE VIEW public.v_damage_sources"
    ];

    foreach (string fragment in requiredFragments)
    {
      Assert.Contains(fragment, fixture.MigrationSql, StringComparison.Ordinal);
    }
  }

  [Fact]
  public void ReferenceQueriesTargetCreatedViews()
  {
    Dictionary<string, string> expectedViewByQuery = new(StringComparer.Ordinal)
    {
      ["balance_per_area.sql"] = "public.v_balance_per_area",
      ["damage_sources.sql"] = "public.v_damage_sources",
      ["kill_breakdown.sql"] = "public.v_kill_breakdown",
      ["session_summary.sql"] = "public.v_session_summary"
    };

    Assert.Equal(expectedViewByQuery.Keys.Order(StringComparer.Ordinal), fixture.QuerySqlByName.Keys);

    foreach ((string queryFile, string viewName) in expectedViewByQuery)
    {
      Assert.Contains($"FROM {viewName}", fixture.GetQuery(queryFile), StringComparison.Ordinal);
      Assert.Contains($"CREATE OR REPLACE VIEW {viewName}", fixture.MigrationSql, StringComparison.Ordinal);
    }
  }

  [Fact]
  public void SeedDataCoversRequiredFamiliesPlayersBuildsAndPlatforms()
  {
    string[] requiredEventIds =
    [
      "enemy_killed",
      "death",
      "long_frame",
      "area_start",
      "area_complete",
      "encounter_start",
      "encounter_cleared",
      "boss_encounter_start",
      "boss_phase_change",
      "boss_damage",
      "boss_defeated",
      "error"
    ];

    string[] requiredPlatforms = ["windows", "linux", "macos", "editor"];
    string[] requiredBuilds = ["v0.6.0-alpha", "v0.6.1-alpha", "v0.6.2-alpha"];
    string[] requiredUsers =
    [
      "anon:aurora-probe",
      "steam:sample-1001",
      "steam:sample-1002",
      "editor:qa-cassiopeia"
    ];

    foreach (string eventId in requiredEventIds)
    {
      Assert.Contains($"'{eventId}'", fixture.SeedSql, StringComparison.Ordinal);
    }

    foreach (string platform in requiredPlatforms)
    {
      Assert.Contains($"'{platform}'", fixture.SeedSql, StringComparison.Ordinal);
    }

    foreach (string build in requiredBuilds)
    {
      Assert.Contains($"'{build}'", fixture.SeedSql, StringComparison.Ordinal);
    }

    foreach (string user in requiredUsers)
    {
      Assert.Contains($"'{user}'", fixture.SeedSql, StringComparison.Ordinal);
    }
  }

  [Fact]
  public void SeedDataContainsNoSecretLookingOrRawSteamIdentifierValues()
  {
    string[] forbiddenFragments =
    [
      "supabase.co",
      "service_role",
      "service-role",
      "password",
      "bearer ",
      "apikey",
      "api_key"
    ];

    foreach (string fragment in forbiddenFragments)
    {
      Assert.DoesNotContain(fragment, fixture.SeedSql, StringComparison.OrdinalIgnoreCase);
    }

    Assert.DoesNotMatch(@"\b7656119\d{10}\b", fixture.SeedSql);
    Assert.DoesNotMatch(@"eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.", fixture.SeedSql);
  }

  [Fact]
  public void FixtureBuildsCleanResetScriptInSchemaThenSeedOrder()
  {
    string resetSql = fixture.BuildResetScript();

    int tableIndex = resetSql.IndexOf(
      "CREATE TABLE IF NOT EXISTS public.telemetry_events",
      StringComparison.Ordinal
    );
    int truncateIndex = resetSql.IndexOf(
      "TRUNCATE TABLE public.telemetry_events RESTART IDENTITY",
      StringComparison.Ordinal
    );
    int insertIndex = resetSql.IndexOf("INSERT INTO public.telemetry_events", StringComparison.Ordinal);

    Assert.True(tableIndex >= 0);
    Assert.True(truncateIndex > tableIndex);
    Assert.True(insertIndex > truncateIndex);
    Assert.Contains("COMMIT;", resetSql, StringComparison.Ordinal);
  }
}
