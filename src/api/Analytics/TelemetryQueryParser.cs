using System.Globalization;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Primitives;

namespace TelemetryStudio.Api.Analytics;

public static class TelemetryQueryParser
{
  private const int DefaultPage = 1;
  private const int DefaultPageSize = 25;
  private const int MaximumPageSize = 100;

  public static ParsedQuery<AnalyticsFilter> ParseAnalyticsFilter(IQueryCollection query)
  {
    ValidationBag errors = new();

    DateTimeOffset? from = ParseDate(query, "from", errors);
    DateTimeOffset? to = ParseDate(query, "to", errors);
    string? build = ParseToken(query, "build", 64, errors);
    string? platform = ParsePlatform(query, errors);

    ValidateDateRange(from, to, errors);

    return Build(new AnalyticsFilter(from, to, build, platform), errors);
  }

  public static ParsedQuery<SessionSearchQuery> ParseSessionSearch(IQueryCollection query)
  {
    ValidationBag errors = new();

    DateTimeOffset? from = ParseDate(query, "from", errors);
    DateTimeOffset? to = ParseDate(query, "to", errors);
    string? build = ParseToken(query, "build", 64, errors);
    string? platform = ParsePlatform(query, errors);
    string? player = ParseText(query, "player", 80, errors);
    string? area = ParseText(query, "area", 80, errors);
    bool? hasDeaths = ParseBoolean(query, "hasDeaths", errors);
    bool? hasErrors = ParseBoolean(query, "hasErrors", errors);
    int? minDuration = ParseNonNegativeInt(query, "minDuration", errors);
    int? maxDuration = ParseNonNegativeInt(query, "maxDuration", errors);
    int page = ParseBoundedInt(query, "page", DefaultPage, 1, int.MaxValue, errors);
    int pageSize = ParseBoundedInt(query, "pageSize", DefaultPageSize, 1, MaximumPageSize, errors);
    SessionSortField sortField = ParseSortField(query, errors);
    SortDirection sortDirection = ParseSortDirection(query, errors);

    ValidateDateRange(from, to, errors);
    ValidateDurationRange(minDuration, maxDuration, errors);

    return Build(
      new SessionSearchQuery(
        new AnalyticsFilter(from, to, build, platform),
        player,
        area,
        hasDeaths,
        hasErrors,
        minDuration,
        maxDuration,
        page,
        pageSize,
        sortField,
        sortDirection
      ),
      errors
    );
  }

  public static ParsedQuery<DiagnosticQuery> ParseDiagnosticQuery(IQueryCollection query)
  {
    ValidationBag errors = new();

    AnalyticsFilter filter = ParseFilterFields(query, errors);
    string? area = ParseText(query, "area", 80, errors);

    ValidateDateRange(filter.From, filter.To, errors);

    return Build(new DiagnosticQuery(filter, area), errors);
  }

  public static ParsedQuery<DesignInsightQuery> ParseDesignInsightQuery(IQueryCollection query)
  {
    ValidationBag errors = new();

    AnalyticsFilter filter = ParseFilterFields(query, errors);
    string? area = ParseText(query, "area", 80, errors);

    ValidateDateRange(filter.From, filter.To, errors);

    return Build(new DesignInsightQuery(filter, area), errors);
  }

  public static ParsedQuery<string> ParseSessionId(string? sessionId)
  {
    ValidationBag errors = new();

    if (string.IsNullOrWhiteSpace(sessionId))
    {
      errors.Add("sessionId", "Session id is required.");
      return Build(string.Empty, errors);
    }

    if (sessionId.Length > 128 || !IsSafeToken(sessionId))
    {
      errors.Add("sessionId", "Session id may contain only letters, numbers, '.', '_', ':', or '-'.");
    }

    return Build(sessionId, errors);
  }

  public static ParsedQuery<string> ParsePlayerId(string? playerId)
  {
    ValidationBag errors = new();

    if (string.IsNullOrWhiteSpace(playerId))
    {
      errors.Add("userId", "Player id is required.");
      return Build(string.Empty, errors);
    }

    if (playerId.Length > 128 || !IsSafeToken(playerId))
    {
      errors.Add("userId", "Player id may contain only letters, numbers, '.', '_', ':', or '-'.");
    }

    return Build(playerId, errors);
  }

  private static AnalyticsFilter ParseFilterFields(IQueryCollection query, ValidationBag errors)
  {
    DateTimeOffset? from = ParseDate(query, "from", errors);
    DateTimeOffset? to = ParseDate(query, "to", errors);
    string? build = ParseToken(query, "build", 64, errors);
    string? platform = ParsePlatform(query, errors);

    return new AnalyticsFilter(from, to, build, platform);
  }

  private static DateTimeOffset? ParseDate(IQueryCollection query, string name, ValidationBag errors)
  {
    string? value = GetSingle(query, name);

    if (string.IsNullOrWhiteSpace(value))
    {
      return null;
    }

    if (
      DateTimeOffset.TryParse(
        value,
        CultureInfo.InvariantCulture,
        DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal,
        out DateTimeOffset parsed
      )
    )
    {
      return parsed.ToUniversalTime();
    }

    errors.Add(name, "Use an ISO-8601 timestamp, such as 2026-05-01T00:00:00Z.");
    return null;
  }

  private static string? ParsePlatform(IQueryCollection query, ValidationBag errors)
  {
    string? platform = ParseToken(query, "platform", 32, errors);

    if (
      platform is not null
      && !string.Equals(platform, "windows", StringComparison.OrdinalIgnoreCase)
      && !string.Equals(platform, "linux", StringComparison.OrdinalIgnoreCase)
      && !string.Equals(platform, "macos", StringComparison.OrdinalIgnoreCase)
      && !string.Equals(platform, "editor", StringComparison.OrdinalIgnoreCase)
    )
    {
      errors.Add("platform", "Platform must be windows, linux, macos, or editor.");
    }

    return platform;
  }

  private static string? ParseToken(IQueryCollection query, string name, int maximumLength, ValidationBag errors)
  {
    string? value = GetSingle(query, name);

    if (string.IsNullOrWhiteSpace(value))
    {
      return null;
    }

    if (value.Length > maximumLength || !IsSafeToken(value))
    {
      errors.Add(name, $"{name} contains unsupported characters.");
      return null;
    }

    return value;
  }

  private static string? ParseText(IQueryCollection query, string name, int maximumLength, ValidationBag errors)
  {
    string? value = GetSingle(query, name);

    if (string.IsNullOrWhiteSpace(value))
    {
      return null;
    }

    if (value.Length > maximumLength || ContainsUnsafeTextCharacter(value))
    {
      errors.Add(name, $"{name} contains unsupported characters.");
      return null;
    }

    return value;
  }

  private static bool? ParseBoolean(IQueryCollection query, string name, ValidationBag errors)
  {
    string? value = GetSingle(query, name);

    if (string.IsNullOrWhiteSpace(value))
    {
      return null;
    }

    if (bool.TryParse(value, out bool parsed))
    {
      return parsed;
    }

    errors.Add(name, $"{name} must be true or false.");
    return null;
  }

  private static int? ParseNonNegativeInt(IQueryCollection query, string name, ValidationBag errors)
  {
    string? value = GetSingle(query, name);

    if (string.IsNullOrWhiteSpace(value))
    {
      return null;
    }

    if (int.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out int parsed) && parsed >= 0)
    {
      return parsed;
    }

    errors.Add(name, $"{name} must be a non-negative whole number.");
    return null;
  }

  private static int ParseBoundedInt(
    IQueryCollection query,
    string name,
    int defaultValue,
    int minimum,
    int maximum,
    ValidationBag errors
  )
  {
    string? value = GetSingle(query, name);

    if (string.IsNullOrWhiteSpace(value))
    {
      return defaultValue;
    }

    if (
      int.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out int parsed)
      && parsed >= minimum
      && parsed <= maximum
    )
    {
      return parsed;
    }

    errors.Add(name, $"{name} must be between {minimum.ToString(CultureInfo.InvariantCulture)} and {maximum.ToString(CultureInfo.InvariantCulture)}.");
    return defaultValue;
  }

  private static SessionSortField ParseSortField(IQueryCollection query, ValidationBag errors)
  {
    string? value = GetSingle(query, "sort");

    if (string.IsNullOrWhiteSpace(value) || string.Equals(value, "startedAt", StringComparison.OrdinalIgnoreCase))
    {
      return SessionSortField.StartedAt;
    }

    if (string.Equals(value, "durationSeconds", StringComparison.OrdinalIgnoreCase))
    {
      return SessionSortField.DurationSeconds;
    }

    if (string.Equals(value, "eventCount", StringComparison.OrdinalIgnoreCase))
    {
      return SessionSortField.EventCount;
    }

    if (string.Equals(value, "killCount", StringComparison.OrdinalIgnoreCase))
    {
      return SessionSortField.KillCount;
    }

    if (string.Equals(value, "deathCount", StringComparison.OrdinalIgnoreCase))
    {
      return SessionSortField.DeathCount;
    }

    if (string.Equals(value, "errorCount", StringComparison.OrdinalIgnoreCase))
    {
      return SessionSortField.ErrorCount;
    }

    errors.Add("sort", "Sort must be startedAt, durationSeconds, eventCount, killCount, deathCount, or errorCount.");
    return SessionSortField.StartedAt;
  }

  private static SortDirection ParseSortDirection(IQueryCollection query, ValidationBag errors)
  {
    string? value = GetSingle(query, "direction");

    if (string.IsNullOrWhiteSpace(value) || string.Equals(value, "desc", StringComparison.OrdinalIgnoreCase))
    {
      return SortDirection.Descending;
    }

    if (string.Equals(value, "asc", StringComparison.OrdinalIgnoreCase))
    {
      return SortDirection.Ascending;
    }

    errors.Add("direction", "Direction must be asc or desc.");
    return SortDirection.Descending;
  }

  private static void ValidateDateRange(DateTimeOffset? from, DateTimeOffset? to, ValidationBag errors)
  {
    if (from is null)
    {
      return;
    }

    if (to is null)
    {
      return;
    }

    if (from.Value >= to.Value)
    {
      errors.Add("to", "to must be later than from.");
    }
  }

  private static void ValidateDurationRange(int? minDuration, int? maxDuration, ValidationBag errors)
  {
    if (minDuration is not null && maxDuration is not null && minDuration > maxDuration)
    {
      errors.Add("maxDuration", "maxDuration must be greater than or equal to minDuration.");
    }
  }

  private static string? GetSingle(IQueryCollection query, string name)
  {
    return query.TryGetValue(name, out StringValues values) ? values.ToString() : null;
  }

  private static bool IsSafeToken(string value)
  {
    foreach (char character in value)
    {
      if (
        !char.IsLetterOrDigit(character)
        && character != '.'
        && character != '_'
        && character != ':'
        && character != '-'
      )
      {
        return false;
      }
    }

    return true;
  }

  private static bool ContainsUnsafeTextCharacter(string value)
  {
    foreach (char character in value)
    {
      if (char.IsControl(character) || character is '/' or '\\')
      {
        return true;
      }
    }

    return false;
  }

  private static ParsedQuery<T> Build<T>(T value, ValidationBag errors)
  {
    return new ParsedQuery<T>(errors.Count == 0 ? value : default, errors.ToDictionary());
  }

  private sealed class ValidationBag
  {
    private readonly Dictionary<string, List<string>> errors = new(StringComparer.Ordinal);

    public int Count => errors.Count;

    public void Add(string key, string message)
    {
      if (!errors.TryGetValue(key, out List<string>? messages))
      {
        messages = [];
        errors.Add(key, messages);
      }

      messages.Add(message);
    }

    public Dictionary<string, string[]> ToDictionary()
    {
      return errors.ToDictionary(
        pair => pair.Key,
        pair => pair.Value.ToArray(),
        StringComparer.Ordinal
      );
    }
  }
}
