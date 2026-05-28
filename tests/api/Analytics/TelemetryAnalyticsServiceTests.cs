using System.Globalization;
using TelemetryStudio.Api.Analytics;

namespace TelemetryStudio.Api.Tests.Analytics;

public sealed class TelemetryAnalyticsServiceTests
{
  private static readonly DateTimeOffset FixedNow = DateTimeOffset.Parse(
    "2026-05-27T12:00:00Z",
    CultureInfo.InvariantCulture
  );

  [Fact]
  public async Task GetOverviewReturnsSampleTotals()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    OverviewResponse overview = await service.GetOverviewAsync(
      new AnalyticsFilter(null, null, null, null),
      CancellationToken.None
    );

    Assert.Equal(FixedNow, overview.Range.GeneratedAt);
    Assert.Equal("UTC", overview.Range.TimeZone);
    Assert.Equal(4, overview.Totals.SessionCount);
    Assert.Equal(4, overview.Totals.PlayerCount);
    Assert.Equal(48, overview.Totals.EventCount);
    Assert.Equal(6, overview.Totals.KillCount);
    Assert.Equal(2, overview.Totals.DeathCount);
    Assert.Equal(3, overview.Totals.ErrorCount);
    Assert.Equal(3, overview.Totals.LongFrameCount);
    Assert.Equal(4, overview.Totals.BossEventCount);
    Assert.Equal(10m, overview.Totals.EnergyCollected);
    Assert.Equal(376, overview.Totals.AverageDurationSeconds);
    Assert.Contains(overview.Builds, build => build.Key == "v0.6.1-alpha" && build.SessionCount == 2);
    Assert.Contains(overview.Platforms, platform => platform.Key == "linux" && platform.EventCount == 14);
    Assert.Contains(overview.Areas, area => area.Area == "Dread Halo" && area.AverageCompletionSeconds == 426);
    Assert.Contains(overview.Attention, signal => signal.Kind == "errors" && signal.Count == 3);
  }

  [Fact]
  public async Task GetOverviewAppliesAnalyticsFilters()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    OverviewResponse overview = await service.GetOverviewAsync(
      new AnalyticsFilter(
        DateTimeOffset.Parse("2026-05-02T00:00:00Z", CultureInfo.InvariantCulture),
        DateTimeOffset.Parse("2026-05-03T00:00:00Z", CultureInfo.InvariantCulture),
        "v0.6.1-alpha",
        "linux"
      ),
      CancellationToken.None
    );

    Assert.Equal(1, overview.Totals.SessionCount);
    Assert.Equal(14, overview.Totals.EventCount);
    Assert.Single(overview.Builds);
    Assert.Single(overview.Platforms);
    Assert.Equal("Basilisk", await FirstPlayerNameAsync(service));
  }

  [Fact]
  public async Task GetOverviewReturnsEmptyTotalsWhenNoSessionsMatch()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    OverviewResponse overview = await service.GetOverviewAsync(
      new AnalyticsFilter(null, null, "v9.9.9-alpha", null),
      CancellationToken.None
    );

    Assert.Equal(0, overview.Totals.SessionCount);
    Assert.Equal(0, overview.Totals.AverageDurationSeconds);
    Assert.Empty(overview.Builds);
    Assert.Empty(overview.Areas);
  }

  [Fact]
  public async Task SearchSessionsAppliesFiltersAndPaging()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    SessionListResponse sessions = await service.SearchSessionsAsync(
      new SessionSearchQuery(
        new AnalyticsFilter(null, null, "v0.6.1-alpha", "macos"),
        "Citrine",
        "Void Garden",
        true,
        true,
        300,
        400,
        1,
        10,
        SessionSortField.StartedAt,
        SortDirection.Descending
      ),
      CancellationToken.None
    );

    Assert.Equal(1, sessions.TotalCount);
    SessionSummaryResponse session = Assert.Single(sessions.Items);
    Assert.Equal("sample-session-citrine-003", session.SessionId);
    Assert.Equal("Citrine", session.Player.DisplayName);
    Assert.True(session.Player.HasLinkedSteamAccount);
    Assert.Equal("Void Garden", session.LastArea);
  }

  [Fact]
  public async Task SearchSessionsCanFilterSessionsWithoutDeathsOrErrors()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    SessionListResponse sessions = await service.SearchSessionsAsync(
      new SessionSearchQuery(
        new AnalyticsFilter(null, null, null, null),
        null,
        null,
        false,
        false,
        null,
        null,
        1,
        25,
        SessionSortField.StartedAt,
        SortDirection.Descending
      ),
      CancellationToken.None
    );

    SessionSummaryResponse session = Assert.Single(sessions.Items);
    Assert.Equal("sample-session-basilisk-002", session.SessionId);
  }

  [Theory]
  [InlineData(SessionSortField.StartedAt, SortDirection.Ascending)]
  [InlineData(SessionSortField.StartedAt, SortDirection.Descending)]
  [InlineData(SessionSortField.DurationSeconds, SortDirection.Ascending)]
  [InlineData(SessionSortField.DurationSeconds, SortDirection.Descending)]
  [InlineData(SessionSortField.EventCount, SortDirection.Ascending)]
  [InlineData(SessionSortField.EventCount, SortDirection.Descending)]
  [InlineData(SessionSortField.KillCount, SortDirection.Ascending)]
  [InlineData(SessionSortField.KillCount, SortDirection.Descending)]
  [InlineData(SessionSortField.DeathCount, SortDirection.Ascending)]
  [InlineData(SessionSortField.DeathCount, SortDirection.Descending)]
  [InlineData(SessionSortField.ErrorCount, SortDirection.Ascending)]
  [InlineData(SessionSortField.ErrorCount, SortDirection.Descending)]
  public async Task SearchSessionsSortsByRequestedField(
    SessionSortField sortField,
    SortDirection sortDirection
  )
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    SessionListResponse sessions = await service.SearchSessionsAsync(
      new SessionSearchQuery(
        new AnalyticsFilter(null, null, null, null),
        null,
        null,
        null,
        null,
        null,
        null,
        1,
        25,
        sortField,
        sortDirection
      ),
      CancellationToken.None
    );

    IReadOnlyList<double> values = sessions.Items.Select(item => SortValue(item, sortField)).ToList();

    Assert.True(IsSorted(values, sortDirection));
  }

  [Fact]
  public async Task SearchSessionsUsesPageAndPageSize()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    SessionListResponse sessions = await service.SearchSessionsAsync(
      new SessionSearchQuery(
        new AnalyticsFilter(null, null, null, null),
        null,
        null,
        null,
        null,
        null,
        null,
        2,
        2,
        SessionSortField.StartedAt,
        SortDirection.Descending
      ),
      CancellationToken.None
    );

    Assert.Equal(4, sessions.TotalCount);
    Assert.Equal(2, sessions.Items.Count);
    Assert.Equal("sample-session-basilisk-002", sessions.Items[0].SessionId);
  }

  [Fact]
  public async Task GetSessionDetailReturnsSummarySegmentsAndNotableEvents()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    SessionDetailResponse? detail = await service.GetSessionDetailAsync(
      "sample-session-basilisk-002",
      CancellationToken.None
    );

    Assert.NotNull(detail);
    Assert.Equal("Basilisk", detail.Summary.Player.DisplayName);
    Assert.Equal(14, detail.Summary.EventCount);
    Assert.Contains(detail.AreaSegments, segment => segment.Area == "Dread Halo" && segment.EventCount == 8);
    Assert.Equal(4, detail.NotableEvents.Count);
    Assert.Contains(detail.NotableEvents, telemetryEvent => telemetryEvent.Category == "boss");
    Assert.All(detail.NotableEvents, telemetryEvent => Assert.DoesNotContain("steamId", telemetryEvent.Metadata.Keys));

    SessionDetailResponse? auroraDetail = await service.GetSessionDetailAsync(
      "sample-session-aurora-001",
      CancellationToken.None
    );

    Assert.NotNull(auroraDetail);
    Assert.Contains(auroraDetail.NotableEvents, telemetryEvent => telemetryEvent.EventId == "death");
    Assert.Contains(auroraDetail.NotableEvents, telemetryEvent => telemetryEvent.EventId == "error");
    Assert.Contains(auroraDetail.NotableEvents, telemetryEvent => telemetryEvent.EventId == "long_frame");
  }

  [Fact]
  public async Task GetSessionTimelineReturnsOrderedEventsWithElapsedSeconds()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    SessionTimelineResponse? timeline = await service.GetSessionTimelineAsync(
      "sample-session-aurora-001",
      CancellationToken.None
    );

    Assert.NotNull(timeline);
    Assert.Equal("sample-session-aurora-001", timeline.SessionId);
    Assert.Equal(13, timeline.Events.Count);
    Assert.Equal(0, timeline.Events[0].ElapsedSeconds);
    Assert.Equal(326, timeline.Events[^1].ElapsedSeconds);
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Category == "lifecycle");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Category == "area");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Category == "encounter");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Category == "combat");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Category == "performance");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Category == "death");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Category == "error");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Label == "Killed Drone");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Label == "Death: shield_break");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Label == "warning error");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Label == "Long frame 42.7ms");
  }

  [Fact]
  public async Task GetPlayerDetailReturnsHistoryAndSafeIdentityPolicy()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);
    string playerId = await PlayerLookupIdAsync(service, "Citrine");

    PlayerDetailResponse? detail = await service.GetPlayerDetailAsync(playerId, CancellationToken.None);

    Assert.NotNull(detail);
    Assert.Equal("Citrine", detail.Player.DisplayName);
    Assert.StartsWith("player-citrine-", detail.Player.LookupId, StringComparison.Ordinal);
    Assert.True(detail.Player.HasLinkedSteamAccount);
    Assert.Equal(1, detail.SessionCount);
    Assert.Equal(370, detail.TotalPlaytimeSeconds);
    Assert.Equal(1, detail.KillCount);
    Assert.Equal(1, detail.DeathCount);
    Assert.Equal(1, detail.ErrorCount);
    Assert.Equal(1, detail.LongFrameCount);
    Assert.Equal("v0.6.1-alpha", Assert.Single(detail.Builds).Key);
    Assert.Equal("macos", Assert.Single(detail.Platforms).Key);
    Assert.Equal(3, detail.RecentAnomalies.Count);
    Assert.Contains(detail.RecentAnomalies, anomaly => anomaly.Kind == "death");
    Assert.Contains(detail.Sessions, session => session.SessionId == "sample-session-citrine-003");
    Assert.False(detail.IdentifierPolicy.RawIdentifierAvailable);
    Assert.Null(detail.IdentifierPolicy.RawIdentifier);
  }

  [Fact]
  public async Task GetPlayerDetailAcceptsAliasAndReturnsNullForMissingPlayer()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    PlayerDetailResponse? detail = await service.GetPlayerDetailAsync("Basilisk", CancellationToken.None);
    PlayerDetailResponse? missing = await service.GetPlayerDetailAsync("missing-player", CancellationToken.None);

    Assert.NotNull(detail);
    Assert.Equal("Basilisk", detail.Player.DisplayName);
    Assert.Empty(detail.RecentAnomalies);
    Assert.Null(missing);
  }

  [Fact]
  public async Task DiagnosticQueriesReturnFilteredErrorsAndLongFrames()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    DiagnosticEventListResponse errors = await service.GetDiagnosticErrorsAsync(
      new DiagnosticQuery(new AnalyticsFilter(null, null, "v0.6.1-alpha", "macos"), "Void Garden"),
      CancellationToken.None
    );
    DiagnosticEventListResponse longFrames = await service.GetDiagnosticLongFramesAsync(
      new DiagnosticQuery(new AnalyticsFilter(null, null, null, null), "Cradle"),
      CancellationToken.None
    );

    DiagnosticEventResponse error = Assert.Single(errors.Items);
    Assert.Equal(1, errors.TotalCount);
    Assert.Equal("Citrine", error.Player.DisplayName);
    Assert.Equal("error", error.Severity);
    Assert.Equal("event-36", error.TimelineAnchor);
    Assert.DoesNotContain("steamId", error.Metadata.Keys);

    DiagnosticEventResponse longFrame = Assert.Single(longFrames.Items);
    Assert.Equal("Aurora", longFrame.Player.DisplayName);
    Assert.Equal(42.700m, longFrame.Value);
    Assert.Equal("Long frame 42.7ms", longFrame.Label);
  }

  [Fact]
  public async Task BuildRegressionsCompareBuildsInFirstSeenOrder()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    BuildRegressionResponse regressions = await service.GetBuildRegressionsAsync(
      new AnalyticsFilter(null, null, null, null),
      CancellationToken.None
    );

    Assert.Collection(
      regressions.Builds,
      build =>
      {
        Assert.Equal("v0.6.0-alpha", build.BuildVersion);
        Assert.Equal(0, build.DeathDelta);
        Assert.Equal(326, build.AverageDurationSeconds);
      },
      build =>
      {
        Assert.Equal("v0.6.1-alpha", build.BuildVersion);
        Assert.Equal(2, build.SessionCount);
        Assert.Equal(0, build.ErrorDelta);
        Assert.Equal(89.5, build.AverageDurationDeltaSeconds);
      },
      build =>
      {
        Assert.Equal("v0.6.2-alpha", build.BuildVersion);
        Assert.Equal(-1, build.DeathDelta);
        Assert.Equal(-68.5, build.AverageDurationDeltaSeconds);
      }
    );
  }

  [Fact]
  public async Task DesignInsightQueriesReturnPacingDeathCombatAndBossSummaries()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    AreaPacingResponse pacing = await service.GetAreaPacingAsync(
      new DesignInsightQuery(new AnalyticsFilter(null, null, null, null), "Void Garden"),
      CancellationToken.None
    );
    DeathSourcesResponse deathSources = await service.GetDeathSourcesAsync(
      new DesignInsightQuery(new AnalyticsFilter(null, null, null, null), null),
      CancellationToken.None
    );

    AreaPacingRowResponse area = Assert.Single(pacing.Areas);
    Assert.Equal("Void Garden", area.Area);
    Assert.Equal(1, area.CompletionCount);
    Assert.Equal(238, area.AverageCompletionSeconds);
    Assert.Equal(296, area.AverageSegmentSeconds);
    Assert.Equal(1, area.DeathCount);
    DropOffIndicatorResponse dropOff = Assert.Single(pacing.DropOffs);
    Assert.Equal(1, dropOff.EndedHereCount);
    Assert.Equal(1, dropOff.DropOffRate);

    Assert.Contains(deathSources.DeathSources, source => source.Source == "LaserDrone" && source.DeathCount == 1);
    Assert.Contains(deathSources.DeathSources, source => source.Source == "VoidBloom" && source.SessionCount == 1);
    Assert.Contains(deathSources.EnemyKills, kill => kill.EnemyType == "Miner" && kill.EnergyDropped == 4);
    Assert.Contains(deathSources.Bosses, boss =>
      boss.BossName == "Dread Halo"
      && boss.EventCount == 4
      && boss.DefeatedCount == 1
      && boss.AverageDefeatSeconds == 208
      && boss.DamageTotal == 45);
  }

  [Fact]
  public async Task PhaseSevenRollupsHandleFallbackNamesAndIncompleteFlows()
  {
    string longAlias = new('A', 48);
    TelemetryEventRecord[] events =
    [
      EventWithContext(1, "anon:sluggy", "slug-session-1", 0, "session_start", null, null, "build-b", "editor", ("playerAlias", "!!!")),
      EventWithContext(2, "anon:sluggy", "slug-session-1", 4, "session_end", null, null, "build-b", "editor"),
      EventWithContext(3, "anon:sluggy", "slug-session-2", 10, "session_start", null, null, "build-a", "windows", ("playerAlias", longAlias)),
      EventWithContext(4, "anon:sluggy", "slug-session-2", 12, "area_start", "Unfinished", null, "build-a", "windows"),
      EventWithContext(5, "anon:sluggy", "slug-session-2", 14, "death", "Unfinished", 1m, "build-a", "windows", ("reason", "timeout")),
      EventWithContext(6, "anon:sluggy", "slug-session-2", 16, "enemy_killed", "Unfinished", 1m, "build-a", "windows"),
      EventWithContext(7, "anon:sluggy", "slug-session-2", 18, "enemy_killed", "Unfinished", 1m, "build-a", "windows", ("enemyType", "Bug"), ("energyDropped", "bad")),
      EventWithContext(8, "anon:sluggy", "slug-session-2", 20, "boss_damage", "Arena", 5m, "build-a", "windows"),
      EventWithContext(9, "anon:sluggy", "slug-session-2", 22, "boss_phase_change", null, 2m, "build-a", "windows"),
      EventWithContext(10, "anon:sluggy", "slug-session-3", 30, "session_start", "Cradle", null, "build-c", "linux", ("playerAlias", "Nova Pilot! ")),
      EventWithContext(11, "anon:sluggy", "slug-session-3", 33, "session_end", "Cradle", null, "build-c", "linux")
    ];
    TelemetryAnalyticsService service = CreateService(events);

    PlayerDetailResponse? player = await service.GetPlayerDetailAsync("anon:sluggy", CancellationToken.None);
    AreaPacingResponse pacing = await service.GetAreaPacingAsync(
      new DesignInsightQuery(new AnalyticsFilter(null, null, null, null), null),
      CancellationToken.None
    );
    DeathSourcesResponse sources = await service.GetDeathSourcesAsync(
      new DesignInsightQuery(new AnalyticsFilter(null, null, null, null), null),
      CancellationToken.None
    );

    Assert.NotNull(player);
    Assert.Collection(
      player.Builds,
      build => Assert.Equal("build-a", build.Key),
      build => Assert.Equal("build-b", build.Key),
      build => Assert.Equal("build-c", build.Key)
    );
    Assert.Contains(player.Sessions, session => session.Player.LookupId.StartsWith("player-player-", StringComparison.Ordinal));
    Assert.Contains(player.Sessions, session => session.Player.LookupId.StartsWith("player-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-", StringComparison.Ordinal));
    Assert.Contains(player.Sessions, session => session.Player.LookupId.StartsWith("player-nova-pilot-", StringComparison.Ordinal));

    Assert.Contains(pacing.Areas, area =>
      area.Area == "Unfinished"
      && area.CompletionCount == 0
      && area.AverageCompletionSeconds == 0
      && area.AverageSegmentSeconds == 6);
    Assert.Contains(pacing.DropOffs, dropOff => dropOff.Area == "Cradle" && dropOff.DropOffRate == 1);
    Assert.Contains(sources.DeathSources, source => source.Source == "timeout" && source.DeathCount == 1);
    Assert.Contains(sources.EnemyKills, kill => kill.EnemyType == "enemy" && kill.EnergyDropped == 0);
    Assert.Contains(sources.EnemyKills, kill => kill.EnemyType == "Bug" && kill.EnergyDropped == 0);
    Assert.Contains(sources.Bosses, boss =>
      boss.BossName == "Arena"
      && boss.DefeatedCount == 0
      && boss.AverageDefeatSeconds == 0
      && boss.DamageTotal == 5);
    Assert.Contains(sources.Bosses, boss => boss.BossName == "Unknown boss");
  }

  [Fact]
  public async Task MissingSessionReturnsNullForDetailAndTimeline()
  {
    TelemetryAnalyticsService service = CreateService(SampleTelemetryEvents.Events);

    SessionDetailResponse? detail = await service.GetSessionDetailAsync("missing", CancellationToken.None);
    SessionTimelineResponse? timeline = await service.GetSessionTimelineAsync("missing", CancellationToken.None);

    Assert.Null(detail);
    Assert.Null(timeline);
  }

  [Fact]
  public async Task CustomEventsCoverFallbackAliasesAndLabels()
  {
    TelemetryEventRecord[] events =
    [
      Event(1, "anon:short", "fallback-a", 0, "session_start", null, null),
      Event(2, "plainidentifierlonger", "fallback-b", 0, "session_start", null, null),
      Event(3, "plainidentifierlonger", "fallback-b", 5, "enemy_killed", "Nowhere", 1m),
      Event(4, "plainidentifierlonger", "fallback-b", 10, "death", "Nowhere", 1m),
      Event(5, "plainidentifierlonger", "fallback-b", 15, "error", "Nowhere", 1m),
      Event(6, "plainidentifierlonger", "fallback-b", 20, "long_frame", "Nowhere", null),
      Event(7, "plainidentifierlonger", "fallback-b", 25, "boss_damage", "Nowhere", 2m),
      Event(8, "plainidentifierlonger", "fallback-b", 30, "area_complete", "Nowhere", 1m, ("durationSeconds", "bad")),
      Event(9, "plainidentifierlonger", "fallback-b", 35, "area_complete", "Nowhere", 1m),
      Event(10, "plainidentifierlonger", "fallback-b", 40, "exception", "Nowhere", 1m),
      Event(11, "plainidentifierlonger", "fallback-b", 45, "mystery_signal", "Nowhere", 1m)
    ];
    TelemetryAnalyticsService service = CreateService(events);

    IReadOnlyList<SessionSummaryProjection> summaries = TelemetryAnalyticsService.BuildSessionSummaries(events);
    SessionTimelineResponse? timeline = await service.GetSessionTimelineAsync("fallback-b", CancellationToken.None);
    OverviewResponse overview = await service.GetOverviewAsync(
      new AnalyticsFilter(null, null, null, null),
      CancellationToken.None
    );

    Assert.Contains(summaries, summary => summary.PlayerDisplayName == "Player short" && summary.FirstArea is null);
    Assert.Contains(summaries, summary => summary.UserId == "anon:short");
    Assert.Contains(summaries, summary => summary.PlayerDisplayName == "Player plainidentif");
    Assert.NotNull(timeline);
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Label == "Killed enemy");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Label == "Death: unknown");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Label == "error error");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Label == "Long frame 0ms");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Label == "boss damage");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.EventId == "exception" && telemetryEvent.Category == "error");
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.EventId == "mystery_signal" && telemetryEvent.Category == "lifecycle");
    Assert.Contains(overview.Areas, area => area.Area == "Nowhere" && area.AverageCompletionSeconds == 0);
  }

  [Fact]
  public async Task AreaSegmentsPreserveRepeatVisitsAndNoAreaSessions()
  {
    TelemetryEventRecord[] events =
    [
      Event(1, "anon:loop", "loop-session", 0, "session_start", null, null),
      Event(2, "anon:loop", "loop-session", 5, "area_start", "Cradle", null),
      Event(3, "anon:loop", "loop-session", 10, "area_complete", "Cradle", 1m),
      Event(4, "anon:loop", "loop-session", 15, "area_start", "Rust Bucket", null),
      Event(5, "anon:loop", "loop-session", 20, "area_complete", "Rust Bucket", 1m),
      Event(6, "anon:loop", "loop-session", 25, "area_start", "Cradle", null),
      Event(7, "anon:loop", "loop-session", 30, "session_end", "Cradle", null),
      Event(8, "anon:none", "no-area-session", 0, "session_start", null, null),
      Event(9, "anon:none", "no-area-session", 5, "session_end", null, null)
    ];
    TelemetryAnalyticsService service = CreateService(events);

    SessionDetailResponse? detail = await service.GetSessionDetailAsync("loop-session", CancellationToken.None);
    SessionDetailResponse? noAreaDetail = await service.GetSessionDetailAsync("no-area-session", CancellationToken.None);

    Assert.NotNull(detail);
    Assert.Collection(
      detail.AreaSegments,
      segment => Assert.Equal("Cradle", segment.Area),
      segment => Assert.Equal("Rust Bucket", segment.Area),
      segment => Assert.Equal("Cradle", segment.Area)
    );
    Assert.NotNull(noAreaDetail);
    Assert.Empty(noAreaDetail.AreaSegments);
  }

  [Fact]
  public async Task ServicePropagatesCancellationAfterStoreReturns()
  {
    TelemetryAnalyticsService service = new(
      new CancellationIgnoringStore(SampleTelemetryEvents.Events),
      new FixedTimeProvider(FixedNow)
    );
    using CancellationTokenSource source = new();
    await source.CancelAsync();

    await Assert.ThrowsAsync<OperationCanceledException>(() => service.GetOverviewAsync(
      new AnalyticsFilter(null, null, null, null),
      source.Token
    ));
  }

  private static async Task<string> FirstPlayerNameAsync(TelemetryAnalyticsService service)
  {
    SessionListResponse sessions = await service.SearchSessionsAsync(
      new SessionSearchQuery(
        new AnalyticsFilter(null, null, "v0.6.1-alpha", "linux"),
        null,
        null,
        null,
        null,
        null,
        null,
        1,
        25,
        SessionSortField.StartedAt,
        SortDirection.Descending
      ),
      CancellationToken.None
    );

    return sessions.Items[0].Player.DisplayName;
  }

  private static async Task<string> PlayerLookupIdAsync(TelemetryAnalyticsService service, string player)
  {
    SessionListResponse sessions = await service.SearchSessionsAsync(
      new SessionSearchQuery(
        new AnalyticsFilter(null, null, null, null),
        player,
        null,
        null,
        null,
        null,
        null,
        1,
        25,
        SessionSortField.StartedAt,
        SortDirection.Descending
      ),
      CancellationToken.None
    );

    return Assert.Single(sessions.Items).Player.LookupId;
  }

  private static TelemetryAnalyticsService CreateService(IReadOnlyList<TelemetryEventRecord> events)
  {
    return new TelemetryAnalyticsService(new StaticTelemetryReadStore(events), new FixedTimeProvider(FixedNow));
  }

  private static TelemetryEventRecord Event(
    long id,
    string userId,
    string sessionId,
    int offsetSeconds,
    string eventId,
    string? area,
    decimal? value,
    params (string Key, string Value)[] metadata
  )
  {
    Dictionary<string, string> eventMetadata = new(StringComparer.Ordinal);

    foreach ((string key, string metadataValue) in metadata)
    {
      eventMetadata.Add(key, metadataValue);
    }

    DateTimeOffset timestamp = DateTimeOffset
      .Parse("2026-05-01T00:00:00Z", CultureInfo.InvariantCulture)
      .AddSeconds(offsetSeconds);

    return new TelemetryEventRecord(
      id,
      userId,
      null,
      sessionId,
      1,
      "test-build",
      "editor",
      timestamp,
      timestamp.AddSeconds(1),
      eventId,
      area,
      value,
      eventMetadata
    );
  }

  private static TelemetryEventRecord EventWithContext(
    long id,
    string userId,
    string sessionId,
    int offsetSeconds,
    string eventId,
    string? area,
    decimal? value,
    string buildVersion,
    string platform,
    params (string Key, string Value)[] metadata
  )
  {
    Dictionary<string, string> eventMetadata = new(StringComparer.Ordinal);

    foreach ((string key, string metadataValue) in metadata)
    {
      eventMetadata.Add(key, metadataValue);
    }

    DateTimeOffset timestamp = DateTimeOffset
      .Parse("2026-05-01T00:00:00Z", CultureInfo.InvariantCulture)
      .AddSeconds(offsetSeconds);

    return new TelemetryEventRecord(
      id,
      userId,
      null,
      sessionId,
      1,
      buildVersion,
      platform,
      timestamp,
      timestamp.AddSeconds(1),
      eventId,
      area,
      value,
      eventMetadata
    );
  }

  private static double SortValue(SessionSummaryResponse item, SessionSortField sortField)
  {
    return sortField switch
    {
      SessionSortField.DurationSeconds => item.DurationSeconds,
      SessionSortField.EventCount => item.EventCount,
      SessionSortField.KillCount => item.KillCount,
      SessionSortField.DeathCount => item.DeathCount,
      SessionSortField.ErrorCount => item.ErrorCount,
      _ => item.StartedAt.ToUnixTimeSeconds()
    };
  }

  private static bool IsSorted(IReadOnlyList<double> values, SortDirection direction)
  {
    for (int index = 1; index < values.Count; index++)
    {
      if (direction == SortDirection.Ascending && values[index - 1] > values[index])
      {
        return false;
      }

      if (direction == SortDirection.Descending && values[index - 1] < values[index])
      {
        return false;
      }
    }

    return true;
  }

  private sealed class StaticTelemetryReadStore : ITelemetryReadStore
  {
    private readonly IReadOnlyList<TelemetryEventRecord> events;

    public StaticTelemetryReadStore(IReadOnlyList<TelemetryEventRecord> events)
    {
      this.events = events;
    }

    public ValueTask<IReadOnlyList<TelemetryEventRecord>> GetEventsAsync(CancellationToken cancellationToken)
    {
      cancellationToken.ThrowIfCancellationRequested();

      return ValueTask.FromResult(events);
    }
  }

  private sealed class CancellationIgnoringStore : ITelemetryReadStore
  {
    private readonly IReadOnlyList<TelemetryEventRecord> events;

    public CancellationIgnoringStore(IReadOnlyList<TelemetryEventRecord> events)
    {
      this.events = events;
    }

    public ValueTask<IReadOnlyList<TelemetryEventRecord>> GetEventsAsync(CancellationToken cancellationToken)
    {
      return ValueTask.FromResult(events);
    }
  }

  private sealed class FixedTimeProvider : TimeProvider
  {
    private readonly DateTimeOffset now;

    public FixedTimeProvider(DateTimeOffset now)
    {
      this.now = now;
    }

    public override DateTimeOffset GetUtcNow()
    {
      return now;
    }
  }
}
