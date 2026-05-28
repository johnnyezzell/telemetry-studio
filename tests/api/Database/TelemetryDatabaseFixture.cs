namespace TelemetryStudio.Api.Tests.Database;

public sealed class TelemetryDatabaseFixture
{
  private readonly string repositoryRoot;
  private readonly Dictionary<string, string> querySqlByName;

  public TelemetryDatabaseFixture()
  {
    repositoryRoot = FindRepositoryRoot();
    MigrationSql = ReadRepositoryFile("db", "migrations", "001_create_telemetry_foundation.sql");
    SeedSql = ReadRepositoryFile("db", "seeds", "001_seed_public_sample_telemetry.sql");
    querySqlByName = LoadQueries();
  }

  public string MigrationSql { get; }

  public string SeedSql { get; }

  public IReadOnlyDictionary<string, string> QuerySqlByName => querySqlByName;

  public string BuildResetScript()
  {
    return string.Join(Environment.NewLine, MigrationSql, SeedSql);
  }

  public string GetQuery(string fileName)
  {
    return querySqlByName[fileName];
  }

  private Dictionary<string, string> LoadQueries()
  {
    string queryDirectory = Path.Combine(repositoryRoot, "db", "queries");
    Dictionary<string, string> queries = new(StringComparer.Ordinal);

    foreach (string file in Directory.GetFiles(queryDirectory, "*.sql").OrderBy(file => file, StringComparer.Ordinal))
    {
      string fileName = Path.GetFileName(file) ?? throw new InvalidOperationException("Query file had no file name.");
      queries.Add(fileName, File.ReadAllText(file));
    }

    return queries;
  }

  private string ReadRepositoryFile(params string[] segments)
  {
    return File.ReadAllText(Path.Combine(new[] { repositoryRoot }.Concat(segments).ToArray()));
  }

  private static string FindRepositoryRoot()
  {
    DirectoryInfo? directory = new(AppContext.BaseDirectory);

    while (directory is not null)
    {
      if (File.Exists(Path.Combine(directory.FullName, "TelemetryStudio.sln")))
      {
        return directory.FullName;
      }

      directory = directory.Parent;
    }

    throw new InvalidOperationException("Unable to locate TelemetryStudio.sln from the test base directory.");
  }
}
