using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Primitives;
using System.Globalization;
using TelemetryStudio.Api.Analytics;

namespace TelemetryStudio.Api.Tests.Analytics;

public sealed class TelemetryQueryParserTests
{
  [Fact]
  public void ParseAnalyticsFilterAcceptsValidFilters()
  {
    ParsedQuery<AnalyticsFilter> parsed = TelemetryQueryParser.ParseAnalyticsFilter(Query(
      ("from", "2026-05-01T00:00:00Z"),
      ("to", "2026-05-05T00:00:00Z"),
      ("build", "v0.6.1-alpha"),
      ("platform", "linux")
    ));

    Assert.True(parsed.IsValid);
    Assert.NotNull(parsed.Value);
    Assert.Equal("v0.6.1-alpha", parsed.Value.BuildVersion);
    Assert.Equal("linux", parsed.Value.Platform);
    Assert.Equal(DateTimeOffset.Parse("2026-05-01T00:00:00Z", CultureInfo.InvariantCulture), parsed.Value.From);
    Assert.Equal(DateTimeOffset.Parse("2026-05-05T00:00:00Z", CultureInfo.InvariantCulture), parsed.Value.To);
  }

  [Fact]
  public void ParseAnalyticsFilterRejectsInvalidDateRangePlatformAndBuild()
  {
    ParsedQuery<AnalyticsFilter> parsed = TelemetryQueryParser.ParseAnalyticsFilter(Query(
      ("from", "not-a-date"),
      ("to", "2026-01-01T00:00:00Z"),
      ("build", "v0.6.1-alpha/drop"),
      ("platform", "console")
    ));

    Assert.False(parsed.IsValid);
    Assert.Null(parsed.Value);
    Assert.Contains("from", parsed.Errors.Keys);
    Assert.Contains("build", parsed.Errors.Keys);
    Assert.Contains("platform", parsed.Errors.Keys);
  }

  [Fact]
  public void ParseAnalyticsFilterRejectsFromAfterTo()
  {
    ParsedQuery<AnalyticsFilter> parsed = TelemetryQueryParser.ParseAnalyticsFilter(Query(
      ("from", "2026-05-05T00:00:00Z"),
      ("to", "2026-05-01T00:00:00Z")
    ));

    Assert.False(parsed.IsValid);
    Assert.Contains("to", parsed.Errors.Keys);
  }

  [Theory]
  [InlineData("from")]
  [InlineData("to")]
  public void ParseAnalyticsFilterAcceptsOpenEndedDateRanges(string dateKey)
  {
    ParsedQuery<AnalyticsFilter> parsed = TelemetryQueryParser.ParseAnalyticsFilter(Query(
      (dateKey, "2026-05-01T00:00:00Z")
    ));

    Assert.True(parsed.IsValid);
  }

  [Fact]
  public void ParseSessionSearchUsesDefaultsWhenFiltersAreMissing()
  {
    ParsedQuery<SessionSearchQuery> parsed = TelemetryQueryParser.ParseSessionSearch(Query());

    Assert.True(parsed.IsValid);
    Assert.NotNull(parsed.Value);
    Assert.Equal(1, parsed.Value.Page);
    Assert.Equal(25, parsed.Value.PageSize);
    Assert.Equal(SessionSortField.StartedAt, parsed.Value.SortField);
    Assert.Equal(SortDirection.Descending, parsed.Value.SortDirection);
    Assert.Null(parsed.Value.Filter.From);
    Assert.Null(parsed.Value.Player);
  }

  [Fact]
  public void ParseSessionSearchAcceptsAllFilters()
  {
    ParsedQuery<SessionSearchQuery> parsed = TelemetryQueryParser.ParseSessionSearch(Query(
      ("from", "2026-05-01T00:00:00Z"),
      ("to", "2026-05-05T00:00:00Z"),
      ("build", "v0.6.1-alpha"),
      ("platform", "macos"),
      ("player", "Citrine"),
      ("area", "Void Garden"),
      ("hasDeaths", "true"),
      ("hasErrors", "false"),
      ("minDuration", "10"),
      ("maxDuration", "600"),
      ("page", "2"),
      ("pageSize", "5"),
      ("sort", "durationSeconds"),
      ("direction", "asc")
    ));

    Assert.True(parsed.IsValid);
    Assert.NotNull(parsed.Value);
    Assert.Equal("Citrine", parsed.Value.Player);
    Assert.Equal("Void Garden", parsed.Value.Area);
    Assert.True(parsed.Value.HasDeaths);
    Assert.False(parsed.Value.HasErrors);
    Assert.Equal(10, parsed.Value.MinDurationSeconds);
    Assert.Equal(600, parsed.Value.MaxDurationSeconds);
    Assert.Equal(2, parsed.Value.Page);
    Assert.Equal(5, parsed.Value.PageSize);
    Assert.Equal(SessionSortField.DurationSeconds, parsed.Value.SortField);
    Assert.Equal(SortDirection.Ascending, parsed.Value.SortDirection);
  }

  [Theory]
  [InlineData("startedAt", SessionSortField.StartedAt)]
  [InlineData("durationSeconds", SessionSortField.DurationSeconds)]
  [InlineData("eventCount", SessionSortField.EventCount)]
  [InlineData("killCount", SessionSortField.KillCount)]
  [InlineData("deathCount", SessionSortField.DeathCount)]
  [InlineData("errorCount", SessionSortField.ErrorCount)]
  public void ParseSessionSearchAcceptsSortFields(string sort, SessionSortField expected)
  {
    ParsedQuery<SessionSearchQuery> parsed = TelemetryQueryParser.ParseSessionSearch(Query(("sort", sort)));

    Assert.True(parsed.IsValid);
    Assert.NotNull(parsed.Value);
    Assert.Equal(expected, parsed.Value.SortField);
  }

  [Fact]
  public void ParseSessionSearchRejectsInvalidFilters()
  {
    ParsedQuery<SessionSearchQuery> parsed = TelemetryQueryParser.ParseSessionSearch(Query(
      ("platform", "switch"),
      ("player", "bad/player"),
      ("area", "bad\\area"),
      ("hasDeaths", "maybe"),
      ("hasErrors", "1"),
      ("minDuration", "-1"),
      ("maxDuration", "abc"),
      ("page", "0"),
      ("pageSize", "101"),
      ("sort", "player"),
      ("direction", "sideways")
    ));

    Assert.False(parsed.IsValid);
    Assert.Contains("platform", parsed.Errors.Keys);
    Assert.Contains("player", parsed.Errors.Keys);
    Assert.Contains("area", parsed.Errors.Keys);
    Assert.Contains("hasDeaths", parsed.Errors.Keys);
    Assert.Contains("hasErrors", parsed.Errors.Keys);
    Assert.Contains("minDuration", parsed.Errors.Keys);
    Assert.Contains("maxDuration", parsed.Errors.Keys);
    Assert.Contains("page", parsed.Errors.Keys);
    Assert.Contains("pageSize", parsed.Errors.Keys);
    Assert.Contains("sort", parsed.Errors.Keys);
    Assert.Contains("direction", parsed.Errors.Keys);
  }

  [Fact]
  public void ParseSessionSearchRejectsDurationRange()
  {
    ParsedQuery<SessionSearchQuery> parsed = TelemetryQueryParser.ParseSessionSearch(Query(
      ("minDuration", "120"),
      ("maxDuration", "60")
    ));

    Assert.False(parsed.IsValid);
    Assert.Contains("maxDuration", parsed.Errors.Keys);
  }

  [Fact]
  public void ParseSessionSearchRejectsOverlongText()
  {
    string longPlayer = new('a', 81);
    string longBuild = new('b', 65);

    ParsedQuery<SessionSearchQuery> parsed = TelemetryQueryParser.ParseSessionSearch(Query(
      ("player", longPlayer),
      ("build", longBuild)
    ));

    Assert.False(parsed.IsValid);
    Assert.Contains("player", parsed.Errors.Keys);
    Assert.Contains("build", parsed.Errors.Keys);
  }

  [Fact]
  public void ParseSessionIdAcceptsSafeSampleSessionIds()
  {
    ParsedQuery<string> parsed = TelemetryQueryParser.ParseSessionId("sample-session-basilisk-002");

    Assert.True(parsed.IsValid);
    Assert.Equal("sample-session-basilisk-002", parsed.Value);
  }

  [Theory]
  [InlineData(null)]
  [InlineData("")]
  [InlineData("bad session")]
  [InlineData("bad/session")]
  public void ParseSessionIdRejectsUnsafeIds(string? sessionId)
  {
    ParsedQuery<string> parsed = TelemetryQueryParser.ParseSessionId(sessionId);

    Assert.False(parsed.IsValid);
    Assert.Contains("sessionId", parsed.Errors.Keys);
  }

  [Fact]
  public void ParseSessionIdRejectsOverlongIds()
  {
    ParsedQuery<string> parsed = TelemetryQueryParser.ParseSessionId(new string('s', 129));

    Assert.False(parsed.IsValid);
    Assert.Contains("sessionId", parsed.Errors.Keys);
  }

  [Fact]
  public void ParsePlayerIdAcceptsSafeLookupIds()
  {
    ParsedQuery<string> parsed = TelemetryQueryParser.ParsePlayerId("player-basilisk-1234abcd");

    Assert.True(parsed.IsValid);
    Assert.Equal("player-basilisk-1234abcd", parsed.Value);
  }

  [Theory]
  [InlineData(null)]
  [InlineData("")]
  [InlineData("bad player")]
  [InlineData("bad/player")]
  public void ParsePlayerIdRejectsUnsafeIds(string? playerId)
  {
    ParsedQuery<string> parsed = TelemetryQueryParser.ParsePlayerId(playerId);

    Assert.False(parsed.IsValid);
    Assert.Contains("userId", parsed.Errors.Keys);
  }

  [Fact]
  public void ParsePlayerIdRejectsOverlongIds()
  {
    ParsedQuery<string> parsed = TelemetryQueryParser.ParsePlayerId(new string('p', 129));

    Assert.False(parsed.IsValid);
    Assert.Contains("userId", parsed.Errors.Keys);
  }

  [Fact]
  public void ParseDiagnosticQueryAcceptsSharedFiltersAndArea()
  {
    ParsedQuery<DiagnosticQuery> parsed = TelemetryQueryParser.ParseDiagnosticQuery(Query(
      ("from", "2026-05-01T00:00:00Z"),
      ("to", "2026-05-05T00:00:00Z"),
      ("build", "v0.6.1-alpha"),
      ("platform", "macos"),
      ("area", "Void Garden")
    ));

    Assert.True(parsed.IsValid);
    Assert.NotNull(parsed.Value);
    Assert.Equal("Void Garden", parsed.Value.Area);
    Assert.Equal("v0.6.1-alpha", parsed.Value.Filter.BuildVersion);
  }

  [Fact]
  public void ParseDesignInsightQueryRejectsInvalidSharedFilters()
  {
    ParsedQuery<DesignInsightQuery> parsed = TelemetryQueryParser.ParseDesignInsightQuery(Query(
      ("from", "2026-05-05T00:00:00Z"),
      ("to", "2026-05-01T00:00:00Z"),
      ("platform", "console"),
      ("area", "bad/area")
    ));

    Assert.False(parsed.IsValid);
    Assert.Contains("to", parsed.Errors.Keys);
    Assert.Contains("platform", parsed.Errors.Keys);
    Assert.Contains("area", parsed.Errors.Keys);
  }

  private static QueryCollection Query(params (string Key, string Value)[] values)
  {
    Dictionary<string, StringValues> query = new(StringComparer.Ordinal);

    foreach ((string key, string value) in values)
    {
      query.Add(key, new StringValues(value));
    }

    return new QueryCollection(query);
  }
}
