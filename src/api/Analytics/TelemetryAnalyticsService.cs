using System.Globalization;

namespace TelemetryStudio.Api.Analytics;

public sealed class TelemetryAnalyticsService : ITelemetryAnalyticsService
{
  private const string UtcTimeZone = "UTC";
  private readonly ITelemetryReadStore readStore;
  private readonly TimeProvider timeProvider;

  public TelemetryAnalyticsService(ITelemetryReadStore readStore, TimeProvider timeProvider)
  {
    this.readStore = readStore;
    this.timeProvider = timeProvider;
  }

  public async Task<OverviewResponse> GetOverviewAsync(
    AnalyticsFilter filter,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    var summaries = ApplyAnalyticsFilter(BuildSessionSummaries(events), filter).ToList();
    var sessionIds = summaries.Select(summary => summary.SessionId).ToHashSet(StringComparer.Ordinal);
    var filteredEvents = events
      .Where(telemetryEvent => sessionIds.Contains(telemetryEvent.SessionId))
      .ToList();

    OverviewTotalsResponse totals = new(
      summaries.Count,
      summaries.Select(summary => summary.PlayerDisplayName).Distinct(StringComparer.Ordinal).Count(),
      filteredEvents.Count,
      summaries.Sum(summary => summary.KillCount),
      summaries.Sum(summary => summary.DeathCount),
      summaries.Sum(summary => summary.ErrorCount),
      summaries.Sum(summary => summary.LongFrameCount),
      summaries.Sum(summary => summary.BossEventCount),
      summaries.Sum(summary => summary.EnergyCollected),
      summaries.Count == 0 ? 0 : summaries.Average(summary => summary.DurationSeconds)
    );

    return new OverviewResponse(
      new DateRangeResponse(filter.From, filter.To, timeProvider.GetUtcNow(), UtcTimeZone),
      totals,
      BuildBreakdowns(summaries, filteredEvents, summary => summary.BuildVersion, telemetryEvent => telemetryEvent.BuildVersion),
      BuildBreakdowns(summaries, filteredEvents, summary => summary.Platform, telemetryEvent => telemetryEvent.Platform),
      BuildAreaOverview(filteredEvents),
      BuildAttentionSignals(totals)
    );
  }

  public async Task<SessionListResponse> SearchSessionsAsync(
    SessionSearchQuery query,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    var filtered = ApplySessionSearch(BuildSessionSummaries(events), query).ToList();
    var items = OrderSessions(filtered, query.SortField, query.SortDirection)
      .Skip((query.Page - 1) * query.PageSize)
      .Take(query.PageSize)
      .Select(MapSummary)
      .ToList();

    return new SessionListResponse(query.Page, query.PageSize, filtered.Count, items);
  }

  public async Task<SessionDetailResponse?> GetSessionDetailAsync(
    string sessionId,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    TelemetryEventRecord[] sessionEvents = GetSessionEvents(events, sessionId);

    if (sessionEvents.Length == 0)
    {
      return null;
    }

    SessionSummaryProjection summary = BuildSessionSummaries(sessionEvents).Single();
    DateTimeOffset startedAt = sessionEvents[0].ClientTimestamp;

    return new SessionDetailResponse(
      MapSummary(summary),
      BuildAreaSegments(sessionEvents),
      sessionEvents.Where(IsNotableEvent).Select(telemetryEvent => MapTimelineEvent(telemetryEvent, startedAt)).ToList()
    );
  }

  public async Task<SessionTimelineResponse?> GetSessionTimelineAsync(
    string sessionId,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    TelemetryEventRecord[] sessionEvents = GetSessionEvents(events, sessionId);

    if (sessionEvents.Length == 0)
    {
      return null;
    }

    DateTimeOffset startedAt = sessionEvents[0].ClientTimestamp;
    var timelineEvents = sessionEvents
      .Select(telemetryEvent => MapTimelineEvent(telemetryEvent, startedAt))
      .ToList();

    return new SessionTimelineResponse(sessionId, timelineEvents);
  }

  public async Task<PlayerDetailResponse?> GetPlayerDetailAsync(
    string playerId,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    var summaries = BuildSessionSummaries(events)
      .Where(summary => IsPlayerMatch(summary, playerId))
      .OrderByDescending(summary => summary.StartedAt)
      .ThenBy(summary => summary.SessionId, StringComparer.Ordinal)
      .ToList();

    if (summaries.Count == 0)
    {
      return null;
    }

    var sessionIds = summaries.Select(summary => summary.SessionId).ToHashSet(StringComparer.Ordinal);
    var playerEvents = events
      .Where(telemetryEvent => sessionIds.Contains(telemetryEvent.SessionId))
      .OrderByDescending(telemetryEvent => telemetryEvent.ClientTimestamp)
      .ThenByDescending(telemetryEvent => telemetryEvent.SequenceId)
      .ToList();
    SessionSummaryProjection firstSummary = summaries[0];

    return new PlayerDetailResponse(
      new PlayerIdentityResponse(
        BuildPlayerLookupId(firstSummary.UserId, firstSummary.PlayerDisplayName),
        firstSummary.PlayerDisplayName,
        summaries.Any(summary => summary.HasLinkedSteamAccount)
      ),
      summaries.Count,
      summaries.Sum(summary => summary.DurationSeconds),
      summaries.Max(summary => summary.EndedAt),
      summaries.Sum(summary => summary.KillCount),
      summaries.Sum(summary => summary.DeathCount),
      summaries.Sum(summary => summary.ErrorCount),
      summaries.Sum(summary => summary.LongFrameCount),
      BuildPlayerBreakdowns(summaries, summary => summary.BuildVersion),
      BuildPlayerBreakdowns(summaries, summary => summary.Platform),
      BuildPlayerAnomalies(playerEvents),
      summaries.Select(MapSummary).ToList(),
      new PlayerIdentifierPolicyResponse(
        false,
        null,
        "Raw telemetry identifiers stay server-side in the public sample dataset."
      )
    );
  }

  public async Task<DiagnosticEventListResponse> GetDiagnosticErrorsAsync(
    DiagnosticQuery query,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    var filteredEvents = ApplyAreaFilter(GetFilteredEvents(events, query.Filter), query.Area)
      .Where(telemetryEvent =>
        string.Equals(telemetryEvent.EventId, "error", StringComparison.Ordinal)
        || string.Equals(telemetryEvent.EventId, "exception", StringComparison.Ordinal))
      .OrderByDescending(telemetryEvent => telemetryEvent.ClientTimestamp)
      .ThenByDescending(telemetryEvent => telemetryEvent.SequenceId)
      .ToList();

    return new DiagnosticEventListResponse(
      BuildRange(query.Filter),
      filteredEvents.Count,
      MapDiagnosticEvents(events, filteredEvents)
    );
  }

  public async Task<DiagnosticEventListResponse> GetDiagnosticLongFramesAsync(
    DiagnosticQuery query,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    var filteredEvents = ApplyAreaFilter(GetFilteredEvents(events, query.Filter), query.Area)
      .Where(telemetryEvent => string.Equals(telemetryEvent.EventId, "long_frame", StringComparison.Ordinal))
      .OrderByDescending(telemetryEvent => telemetryEvent.Value ?? 0)
      .ThenByDescending(telemetryEvent => telemetryEvent.ClientTimestamp)
      .ToList();

    return new DiagnosticEventListResponse(
      BuildRange(query.Filter),
      filteredEvents.Count,
      MapDiagnosticEvents(events, filteredEvents)
    );
  }

  public async Task<BuildRegressionResponse> GetBuildRegressionsAsync(
    AnalyticsFilter filter,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    var rows = ApplyAnalyticsFilter(BuildSessionSummaries(events), filter)
      .GroupBy(summary => summary.BuildVersion, StringComparer.Ordinal)
      .Select(group => new
      {
        BuildVersion = group.Key,
        FirstSessionAt = group.Min(summary => summary.StartedAt),
        SessionCount = group.Count(),
        ErrorCount = group.Sum(summary => summary.ErrorCount),
        LongFrameCount = group.Sum(summary => summary.LongFrameCount),
        DeathCount = group.Sum(summary => summary.DeathCount),
        AverageDurationSeconds = group.Average(summary => summary.DurationSeconds)
      })
      .OrderBy(row => row.FirstSessionAt)
      .ThenBy(row => row.BuildVersion, StringComparer.Ordinal)
      .ToList();

    List<BuildRegressionRowResponse> responseRows = [];

    for (int index = 0; index < rows.Count; index++)
    {
      var current = rows[index];
      var previous = index == 0 ? null : rows[index - 1];

      responseRows.Add(new BuildRegressionRowResponse(
        current.BuildVersion,
        current.SessionCount,
        current.ErrorCount,
        current.LongFrameCount,
        current.DeathCount,
        current.AverageDurationSeconds,
        current.ErrorCount - (previous?.ErrorCount ?? current.ErrorCount),
        current.LongFrameCount - (previous?.LongFrameCount ?? current.LongFrameCount),
        current.DeathCount - (previous?.DeathCount ?? current.DeathCount),
        current.AverageDurationSeconds - (previous?.AverageDurationSeconds ?? current.AverageDurationSeconds)
      ));
    }

    return new BuildRegressionResponse(BuildRange(filter), responseRows);
  }

  public async Task<AreaPacingResponse> GetAreaPacingAsync(
    DesignInsightQuery query,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    var summaries = ApplyAnalyticsFilter(BuildSessionSummaries(events), query.Filter).ToList();
    var filteredEvents = ApplyAreaFilter(GetFilteredEvents(events, query.Filter), query.Area).ToList();
    var filteredAreas = filteredEvents
      .Where(telemetryEvent => telemetryEvent.Area is not null)
      .Select(telemetryEvent => telemetryEvent.Area!)
      .Distinct(StringComparer.Ordinal)
      .ToHashSet(StringComparer.Ordinal);
    var segments = summaries
      .SelectMany(summary => BuildAreaSegments(GetSessionEvents(events, summary.SessionId)))
      .Where(segment => query.Area is null || string.Equals(segment.Area, query.Area, StringComparison.OrdinalIgnoreCase))
      .ToList();

    var rows = filteredEvents
      .Where(telemetryEvent => telemetryEvent.Area is not null)
      .GroupBy(telemetryEvent => telemetryEvent.Area!, StringComparer.Ordinal)
      .Select(group =>
      {
        var completions = group
          .Where(telemetryEvent => string.Equals(telemetryEvent.EventId, "area_complete", StringComparison.Ordinal))
          .Select(ReadDurationSeconds)
          .Where(duration => duration is not null)
          .Select(duration => duration!.Value)
          .ToList();
        var areaSegments = segments
          .Where(segment => string.Equals(segment.Area, group.Key, StringComparison.Ordinal))
          .ToList();

        return new AreaPacingRowResponse(
          group.Key,
          group.Select(telemetryEvent => telemetryEvent.SessionId).Distinct(StringComparer.Ordinal).Count(),
          completions.Count,
          completions.Count == 0 ? 0 : completions.Average(),
          areaSegments.Average(segment => segment.DurationSeconds),
          CountEvents(group, "death"),
          CountEvents(group, "error"),
          CountEvents(group, "long_frame")
        );
      })
      .OrderByDescending(row => row.AverageSegmentSeconds)
      .ThenBy(row => row.Area, StringComparer.Ordinal)
      .ToList();

    var dropOffs = summaries
      .SelectMany(summary => summary.Areas.Select(area => new { Summary = summary, Area = area }))
      .Where(row => query.Area is null || filteredAreas.Contains(row.Area))
      .GroupBy(row => row.Area, StringComparer.Ordinal)
      .Select(group =>
      {
        int sessionCount = group.Select(row => row.Summary.SessionId).Distinct(StringComparer.Ordinal).Count();
        int endedHereCount = group.Count(row => string.Equals(row.Summary.LastArea, group.Key, StringComparison.Ordinal));

        return new DropOffIndicatorResponse(
          group.Key,
          sessionCount,
          endedHereCount,
          sessionCount == 0 ? 0 : endedHereCount / (double)sessionCount
        );
      })
      .OrderByDescending(row => row.DropOffRate)
      .ThenBy(row => row.Area, StringComparer.Ordinal)
      .ToList();

    return new AreaPacingResponse(BuildRange(query.Filter), rows, dropOffs);
  }

  public async Task<DeathSourcesResponse> GetDeathSourcesAsync(
    DesignInsightQuery query,
    CancellationToken cancellationToken
  )
  {
    IReadOnlyList<TelemetryEventRecord> events = await readStore.GetEventsAsync(cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    var filteredEvents = ApplyAreaFilter(GetFilteredEvents(events, query.Filter), query.Area).ToList();

    return new DeathSourcesResponse(
      BuildRange(query.Filter),
      BuildDeathSources(filteredEvents),
      BuildEnemyKills(filteredEvents),
      BuildBossSummaries(filteredEvents)
    );
  }

  public static IReadOnlyList<SessionSummaryProjection> BuildSessionSummaries(
    IEnumerable<TelemetryEventRecord> events
  )
  {
    return events
      .GroupBy(telemetryEvent => telemetryEvent.SessionId, StringComparer.Ordinal)
      .Select(BuildSessionSummary)
      .OrderByDescending(summary => summary.StartedAt)
      .ThenBy(summary => summary.SessionId, StringComparer.Ordinal)
      .ToList();
  }

  public static SessionSummaryResponse MapSummary(SessionSummaryProjection summary)
  {
    return new SessionSummaryResponse(
      summary.SessionId,
      new PlayerIdentityResponse(
        BuildPlayerLookupId(summary.UserId, summary.PlayerDisplayName),
        summary.PlayerDisplayName,
        summary.HasLinkedSteamAccount
      ),
      summary.SessionNumber,
      summary.BuildVersion,
      summary.Platform,
      summary.StartedAt,
      summary.EndedAt,
      summary.DurationSeconds,
      summary.EventCount,
      summary.KillCount,
      summary.DeathCount,
      summary.ErrorCount,
      summary.LongFrameCount,
      summary.BossEventCount,
      summary.EnergyCollected,
      summary.FirstArea,
      summary.LastArea,
      summary.Areas
    );
  }

  private DateRangeResponse BuildRange(AnalyticsFilter filter)
  {
    return new DateRangeResponse(filter.From, filter.To, timeProvider.GetUtcNow(), UtcTimeZone);
  }

  private static List<TelemetryEventRecord> GetFilteredEvents(
    IReadOnlyList<TelemetryEventRecord> events,
    AnalyticsFilter filter
  )
  {
    var filteredSummaries = ApplyAnalyticsFilter(BuildSessionSummaries(events), filter).ToList();
    var sessionIds = filteredSummaries.Select(summary => summary.SessionId).ToHashSet(StringComparer.Ordinal);

    return events
      .Where(telemetryEvent => sessionIds.Contains(telemetryEvent.SessionId))
      .ToList();
  }

  private static IEnumerable<TelemetryEventRecord> ApplyAreaFilter(
    IEnumerable<TelemetryEventRecord> events,
    string? area
  )
  {
    if (area is null)
    {
      return events;
    }

    return events.Where(telemetryEvent => string.Equals(
      telemetryEvent.Area,
      area,
      StringComparison.OrdinalIgnoreCase
    ));
  }

  private static List<OverviewBreakdownResponse> BuildPlayerBreakdowns(
    IReadOnlyList<SessionSummaryProjection> summaries,
    Func<SessionSummaryProjection, string> keySelector
  )
  {
    return summaries
      .GroupBy(keySelector, StringComparer.Ordinal)
      .Select(group => new OverviewBreakdownResponse(
        group.Key,
        group.Count(),
        group.Sum(summary => summary.EventCount)
      ))
      .OrderByDescending(row => row.SessionCount)
      .ThenBy(row => row.Key, StringComparer.Ordinal)
      .ToList();
  }

  private static List<PlayerAnomalyResponse> BuildPlayerAnomalies(
    IReadOnlyList<TelemetryEventRecord> playerEvents
  )
  {
    return playerEvents
      .Where(telemetryEvent =>
        string.Equals(telemetryEvent.EventId, "death", StringComparison.Ordinal)
        || string.Equals(telemetryEvent.EventId, "error", StringComparison.Ordinal)
        || string.Equals(telemetryEvent.EventId, "exception", StringComparison.Ordinal)
        || string.Equals(telemetryEvent.EventId, "long_frame", StringComparison.Ordinal))
      .Take(8)
      .Select(telemetryEvent => new PlayerAnomalyResponse(
        CategorizeTimelineEvent(telemetryEvent.EventId),
        BuildEventLabel(telemetryEvent),
        telemetryEvent.SessionId,
        telemetryEvent.SequenceId,
        telemetryEvent.ClientTimestamp,
        telemetryEvent.Area
      ))
      .ToList();
  }

  private static List<DiagnosticEventResponse> MapDiagnosticEvents(
    IReadOnlyList<TelemetryEventRecord> allEvents,
    IReadOnlyList<TelemetryEventRecord> diagnosticEvents
  )
  {
    var summariesBySessionId = BuildSessionSummaries(allEvents)
      .ToDictionary(summary => summary.SessionId, StringComparer.Ordinal);

    return diagnosticEvents
      .Select(telemetryEvent =>
      {
        SessionSummaryProjection summary = summariesBySessionId[telemetryEvent.SessionId];

        return new DiagnosticEventResponse(
          telemetryEvent.SequenceId,
          telemetryEvent.SessionId,
          new PlayerIdentityResponse(
            BuildPlayerLookupId(summary.UserId, summary.PlayerDisplayName),
            summary.PlayerDisplayName,
            summary.HasLinkedSteamAccount
          ),
          telemetryEvent.BuildVersion,
          telemetryEvent.Platform,
          telemetryEvent.ClientTimestamp,
          telemetryEvent.EventId,
          telemetryEvent.Area,
          telemetryEvent.Value,
          MetadataValueOrDefault(telemetryEvent, "severity", "info"),
          BuildEventLabel(telemetryEvent),
          $"event-{telemetryEvent.SequenceId.ToString(CultureInfo.InvariantCulture)}",
          TelemetryMetadataRedactor.Redact(telemetryEvent.Metadata)
        );
      })
      .ToList();
  }

  private static List<DeathSourceRowResponse> BuildDeathSources(
    IReadOnlyList<TelemetryEventRecord> events
  )
  {
    return events
      .Where(telemetryEvent => string.Equals(telemetryEvent.EventId, "death", StringComparison.Ordinal))
      .GroupBy(ResolveDeathSource, StringComparer.Ordinal)
      .Select(group => new DeathSourceRowResponse(
        group.Key,
        group.Count(),
        group.Select(telemetryEvent => telemetryEvent.SessionId).Distinct(StringComparer.Ordinal).Count()
      ))
      .OrderByDescending(row => row.DeathCount)
      .ThenBy(row => row.Source, StringComparer.Ordinal)
      .ToList();
  }

  private static List<EnemyKillRowResponse> BuildEnemyKills(
    IReadOnlyList<TelemetryEventRecord> events
  )
  {
    return events
      .Where(telemetryEvent => string.Equals(telemetryEvent.EventId, "enemy_killed", StringComparison.Ordinal))
      .GroupBy(telemetryEvent => MetadataValueOrDefault(telemetryEvent, "enemyType", "enemy"), StringComparer.Ordinal)
      .Select(group => new EnemyKillRowResponse(
        group.Key,
        group.Count(),
        group.Sum(ReadEnergyDropped)
      ))
      .OrderByDescending(row => row.KillCount)
      .ThenBy(row => row.EnemyType, StringComparer.Ordinal)
      .ToList();
  }

  private static List<BossSummaryRowResponse> BuildBossSummaries(
    IReadOnlyList<TelemetryEventRecord> events
  )
  {
    return events
      .Where(telemetryEvent => telemetryEvent.EventId.StartsWith("boss_", StringComparison.Ordinal))
      .GroupBy(ResolveBossName, StringComparer.Ordinal)
      .Select(group =>
      {
        var defeatDurations = group
          .Where(telemetryEvent => string.Equals(telemetryEvent.EventId, "boss_defeated", StringComparison.Ordinal))
          .Select(ReadDurationSeconds)
          .Where(duration => duration is not null)
          .Select(duration => duration!.Value)
          .ToList();

        return new BossSummaryRowResponse(
          group.Key,
          group.Count(),
          group.Count(telemetryEvent => string.Equals(telemetryEvent.EventId, "boss_defeated", StringComparison.Ordinal)),
          defeatDurations.Count == 0 ? 0 : defeatDurations.Average(),
          group
            .Where(telemetryEvent => string.Equals(telemetryEvent.EventId, "boss_damage", StringComparison.Ordinal))
            .Sum(telemetryEvent => telemetryEvent.Value ?? 0)
        );
      })
      .OrderByDescending(row => row.EventCount)
      .ThenBy(row => row.BossName, StringComparer.Ordinal)
      .ToList();
  }

  private static IEnumerable<SessionSummaryProjection> ApplyAnalyticsFilter(
    IEnumerable<SessionSummaryProjection> summaries,
    AnalyticsFilter filter
  )
  {
    IEnumerable<SessionSummaryProjection> filtered = summaries;

    if (filter.From is not null)
    {
      filtered = filtered.Where(summary => summary.StartedAt >= filter.From.Value);
    }

    if (filter.To is not null)
    {
      filtered = filtered.Where(summary => summary.StartedAt < filter.To.Value);
    }

    if (filter.BuildVersion is not null)
    {
      filtered = filtered.Where(summary => string.Equals(
        summary.BuildVersion,
        filter.BuildVersion,
        StringComparison.OrdinalIgnoreCase
      ));
    }

    if (filter.Platform is not null)
    {
      filtered = filtered.Where(summary => string.Equals(
        summary.Platform,
        filter.Platform,
        StringComparison.OrdinalIgnoreCase
      ));
    }

    return filtered;
  }

  private static IEnumerable<SessionSummaryProjection> ApplySessionSearch(
    IEnumerable<SessionSummaryProjection> summaries,
    SessionSearchQuery query
  )
  {
    IEnumerable<SessionSummaryProjection> filtered = ApplyAnalyticsFilter(summaries, query.Filter);

    if (query.Player is not null)
    {
      filtered = filtered.Where(summary => summary.PlayerDisplayName.Contains(
        query.Player,
        StringComparison.OrdinalIgnoreCase
      ));
    }

    if (query.Area is not null)
    {
      filtered = filtered.Where(summary => summary.Areas.Any(area => string.Equals(
        area,
        query.Area,
        StringComparison.OrdinalIgnoreCase
      )));
    }

    if (query.HasDeaths is not null)
    {
      filtered = filtered.Where(summary => (summary.DeathCount > 0) == query.HasDeaths.Value);
    }

    if (query.HasErrors is not null)
    {
      filtered = filtered.Where(summary => (summary.ErrorCount > 0) == query.HasErrors.Value);
    }

    if (query.MinDurationSeconds is not null)
    {
      filtered = filtered.Where(summary => summary.DurationSeconds >= query.MinDurationSeconds.Value);
    }

    if (query.MaxDurationSeconds is not null)
    {
      filtered = filtered.Where(summary => summary.DurationSeconds <= query.MaxDurationSeconds.Value);
    }

    return filtered;
  }

  private static IOrderedEnumerable<SessionSummaryProjection> OrderSessions(
    IEnumerable<SessionSummaryProjection> summaries,
    SessionSortField sortField,
    SortDirection sortDirection
  )
  {
    return sortDirection == SortDirection.Ascending
      ? OrderAscending(summaries, sortField)
      : OrderDescending(summaries, sortField);
  }

  private static IOrderedEnumerable<SessionSummaryProjection> OrderAscending(
    IEnumerable<SessionSummaryProjection> summaries,
    SessionSortField sortField
  )
  {
    return sortField switch
    {
      SessionSortField.DurationSeconds => summaries.OrderBy(summary => summary.DurationSeconds),
      SessionSortField.EventCount => summaries.OrderBy(summary => summary.EventCount),
      SessionSortField.KillCount => summaries.OrderBy(summary => summary.KillCount),
      SessionSortField.DeathCount => summaries.OrderBy(summary => summary.DeathCount),
      SessionSortField.ErrorCount => summaries.OrderBy(summary => summary.ErrorCount),
      _ => summaries.OrderBy(summary => summary.StartedAt)
    };
  }

  private static IOrderedEnumerable<SessionSummaryProjection> OrderDescending(
    IEnumerable<SessionSummaryProjection> summaries,
    SessionSortField sortField
  )
  {
    return sortField switch
    {
      SessionSortField.DurationSeconds => summaries.OrderByDescending(summary => summary.DurationSeconds),
      SessionSortField.EventCount => summaries.OrderByDescending(summary => summary.EventCount),
      SessionSortField.KillCount => summaries.OrderByDescending(summary => summary.KillCount),
      SessionSortField.DeathCount => summaries.OrderByDescending(summary => summary.DeathCount),
      SessionSortField.ErrorCount => summaries.OrderByDescending(summary => summary.ErrorCount),
      _ => summaries.OrderByDescending(summary => summary.StartedAt)
    };
  }

  private static SessionSummaryProjection BuildSessionSummary(IGrouping<string, TelemetryEventRecord> group)
  {
    TelemetryEventRecord[] events = group
      .OrderBy(telemetryEvent => telemetryEvent.ClientTimestamp)
      .ThenBy(telemetryEvent => telemetryEvent.SequenceId)
      .ToArray();
    TelemetryEventRecord first = events[0];
    TelemetryEventRecord last = events[^1];
    var areas = events
      .Where(telemetryEvent => telemetryEvent.Area is not null)
      .Select(telemetryEvent => telemetryEvent.Area!)
      .Distinct(StringComparer.Ordinal)
      .Order(StringComparer.Ordinal)
      .ToList();

    return new SessionSummaryProjection(
      group.Key,
      first.UserId,
      events.Any(telemetryEvent => telemetryEvent.SteamId is not null),
      ResolvePlayerDisplayName(events),
      first.SessionNumber,
      first.BuildVersion,
      first.Platform,
      first.ClientTimestamp,
      last.ClientTimestamp,
      SecondsBetween(first.ClientTimestamp, last.ClientTimestamp),
      events.Length,
      CountEvents(events, "enemy_killed"),
      CountEvents(events, "death"),
      CountEvents(events, "error"),
      CountEvents(events, "long_frame"),
      events.Count(telemetryEvent => telemetryEvent.EventId.StartsWith("boss_", StringComparison.Ordinal)),
      events
        .Where(telemetryEvent => string.Equals(telemetryEvent.EventId, "energy_collected", StringComparison.Ordinal))
        .Sum(telemetryEvent => telemetryEvent.Value ?? 0),
      events.FirstOrDefault(telemetryEvent => telemetryEvent.Area is not null)?.Area,
      events.LastOrDefault(telemetryEvent => telemetryEvent.Area is not null)?.Area,
      areas
    );
  }

  private static List<OverviewBreakdownResponse> BuildBreakdowns(
    IReadOnlyList<SessionSummaryProjection> summaries,
    IReadOnlyList<TelemetryEventRecord> events,
    Func<SessionSummaryProjection, string> summaryKeySelector,
    Func<TelemetryEventRecord, string> eventKeySelector
  )
  {
    var eventCounts = events
      .GroupBy(eventKeySelector, StringComparer.Ordinal)
      .ToDictionary(group => group.Key, group => group.Count(), StringComparer.Ordinal);

    return summaries
      .GroupBy(summaryKeySelector, StringComparer.Ordinal)
      .Select(group => new OverviewBreakdownResponse(
        group.Key,
        group.Count(),
        eventCounts[group.Key]
      ))
      .OrderByDescending(breakdown => breakdown.SessionCount)
      .ThenBy(breakdown => breakdown.Key, StringComparer.Ordinal)
      .ToList();
  }

  private static List<OverviewAreaResponse> BuildAreaOverview(
    IReadOnlyList<TelemetryEventRecord> filteredEvents
  )
  {
    return filteredEvents
      .Where(telemetryEvent => telemetryEvent.Area is not null)
      .GroupBy(telemetryEvent => telemetryEvent.Area!, StringComparer.Ordinal)
      .Select(group => new OverviewAreaResponse(
        group.Key,
        group.Select(telemetryEvent => telemetryEvent.SessionId).Distinct(StringComparer.Ordinal).Count(),
        group.Count(),
        CountEvents(group, "death"),
        CountEvents(group, "error"),
        CountEvents(group, "long_frame"),
        AverageAreaCompletionSeconds(group)
      ))
      .OrderByDescending(area => area.EventCount)
      .ThenBy(area => area.Area, StringComparer.Ordinal)
      .ToList();
  }

  private static IReadOnlyList<AttentionSignalResponse> BuildAttentionSignals(OverviewTotalsResponse totals)
  {
    return
    [
      new AttentionSignalResponse("errors", "Errors", totals.ErrorCount),
      new AttentionSignalResponse("deaths", "Deaths", totals.DeathCount),
      new AttentionSignalResponse("longFrames", "Long frames", totals.LongFrameCount)
    ];
  }

  private static List<AreaSegmentResponse> BuildAreaSegments(TelemetryEventRecord[] events)
  {
    var areaSegments = new List<AreaSegmentResponse>();
    var currentAreaEvents = new List<TelemetryEventRecord>();

    foreach (TelemetryEventRecord telemetryEvent in events.Where(telemetryEvent => telemetryEvent.Area is not null))
    {
      if (
        currentAreaEvents.Count > 0
        && !string.Equals(currentAreaEvents[0].Area, telemetryEvent.Area, StringComparison.Ordinal)
      )
      {
        areaSegments.Add(BuildAreaSegment(currentAreaEvents));
        currentAreaEvents.Clear();
      }

      currentAreaEvents.Add(telemetryEvent);
    }

    if (currentAreaEvents.Count > 0)
    {
      areaSegments.Add(BuildAreaSegment(currentAreaEvents));
    }

    return areaSegments;
  }

  private static AreaSegmentResponse BuildAreaSegment(List<TelemetryEventRecord> areaEvents)
  {
    TelemetryEventRecord first = areaEvents[0];
    TelemetryEventRecord last = areaEvents[^1];

    return new AreaSegmentResponse(
      first.Area!,
      first.ClientTimestamp,
      last.ClientTimestamp,
      SecondsBetween(first.ClientTimestamp, last.ClientTimestamp),
      areaEvents.Count,
      CountEvents(areaEvents, "enemy_killed"),
      CountEvents(areaEvents, "death"),
      CountEvents(areaEvents, "error"),
      CountEvents(areaEvents, "long_frame")
    );
  }

  private static TelemetryEventRecord[] GetSessionEvents(
    IEnumerable<TelemetryEventRecord> events,
    string sessionId
  )
  {
    return events
      .Where(telemetryEvent => string.Equals(telemetryEvent.SessionId, sessionId, StringComparison.Ordinal))
      .OrderBy(telemetryEvent => telemetryEvent.ClientTimestamp)
      .ThenBy(telemetryEvent => telemetryEvent.SequenceId)
      .ToArray();
  }

  private static TimelineEventResponse MapTimelineEvent(TelemetryEventRecord telemetryEvent, DateTimeOffset startedAt)
  {
    return new TimelineEventResponse(
      telemetryEvent.SequenceId,
      telemetryEvent.ClientTimestamp,
      SecondsBetween(startedAt, telemetryEvent.ClientTimestamp),
      telemetryEvent.EventId,
      CategorizeTimelineEvent(telemetryEvent.EventId),
      telemetryEvent.Area,
      telemetryEvent.Value,
      BuildEventLabel(telemetryEvent),
      TelemetryMetadataRedactor.Redact(telemetryEvent.Metadata)
    );
  }

  private static string CategorizeTimelineEvent(string eventId)
  {
    if (eventId.StartsWith("session_", StringComparison.Ordinal))
    {
      return "lifecycle";
    }

    if (eventId.StartsWith("area_", StringComparison.Ordinal))
    {
      return "area";
    }

    if (eventId.StartsWith("encounter_", StringComparison.Ordinal))
    {
      return "encounter";
    }

    if (eventId.StartsWith("boss_", StringComparison.Ordinal))
    {
      return "boss";
    }

    return eventId switch
    {
      "enemy_killed" or "player_damage" or "energy_collected" => "combat",
      "death" => "death",
      "error" or "exception" => "error",
      "long_frame" => "performance",
      _ => "lifecycle"
    };
  }

  private static string BuildEventLabel(TelemetryEventRecord telemetryEvent)
  {
    if (string.Equals(telemetryEvent.EventId, "enemy_killed", StringComparison.Ordinal))
    {
      return $"Killed {MetadataValueOrDefault(telemetryEvent, "enemyType", "enemy")}";
    }

    if (string.Equals(telemetryEvent.EventId, "death", StringComparison.Ordinal))
    {
      return $"Death: {MetadataValueOrDefault(telemetryEvent, "reason", "unknown")}";
    }

    if (string.Equals(telemetryEvent.EventId, "error", StringComparison.Ordinal))
    {
      return $"{MetadataValueOrDefault(telemetryEvent, "severity", "error")} error";
    }

    if (string.Equals(telemetryEvent.EventId, "long_frame", StringComparison.Ordinal))
    {
      return FormattableString.Invariant($"Long frame {telemetryEvent.Value ?? 0:0.###}ms");
    }

    if (telemetryEvent.EventId.StartsWith("boss_", StringComparison.Ordinal))
    {
      return telemetryEvent.EventId.Replace('_', ' ');
    }

    return telemetryEvent.EventId.Replace('_', ' ');
  }

  private static bool IsNotableEvent(TelemetryEventRecord telemetryEvent)
  {
    return string.Equals(telemetryEvent.EventId, "death", StringComparison.Ordinal)
      || string.Equals(telemetryEvent.EventId, "error", StringComparison.Ordinal)
      || string.Equals(telemetryEvent.EventId, "long_frame", StringComparison.Ordinal)
      || telemetryEvent.EventId.StartsWith("boss_", StringComparison.Ordinal);
  }

  private static string ResolvePlayerDisplayName(TelemetryEventRecord[] events)
  {
    TelemetryEventRecord? sessionStart = events.FirstOrDefault(telemetryEvent =>
      string.Equals(telemetryEvent.EventId, "session_start", StringComparison.Ordinal)
      && telemetryEvent.Metadata.ContainsKey("playerAlias")
    );

    if (sessionStart is not null)
    {
      return sessionStart.Metadata["playerAlias"];
    }

    return BuildFallbackPlayerName(events[0].UserId);
  }

  private static bool IsPlayerMatch(SessionSummaryProjection summary, string playerId)
  {
    return string.Equals(BuildPlayerLookupId(summary.UserId, summary.PlayerDisplayName), playerId, StringComparison.Ordinal)
      || string.Equals(summary.UserId, playerId, StringComparison.Ordinal)
      || string.Equals(summary.PlayerDisplayName, playerId, StringComparison.OrdinalIgnoreCase);
  }

  private static string BuildPlayerLookupId(string userId, string displayName)
  {
    return FormattableString.Invariant(
      $"player-{SlugifyPlayerName(displayName)}-{StableIdentifierSuffix(userId):x8}"
    );
  }

  private static string BuildFallbackPlayerName(string userId)
  {
    int prefixEnd = userId.IndexOf(':', StringComparison.Ordinal);
    string suffix = prefixEnd >= 0 ? userId[(prefixEnd + 1)..] : userId;
    string trimmed = suffix.Length > 12 ? suffix[..12] : suffix;

    return $"Player {trimmed}";
  }

  private static string SlugifyPlayerName(string displayName)
  {
    Span<char> buffer = stackalloc char[Math.Min(displayName.Length, 40)];
    int length = 0;
    bool previousWasDash = false;

    foreach (char character in displayName)
    {
      if (length == buffer.Length)
      {
        break;
      }

      if (char.IsLetterOrDigit(character))
      {
        buffer[length++] = char.ToLowerInvariant(character);
        previousWasDash = false;
        continue;
      }

      if (!previousWasDash && length > 0)
      {
        buffer[length++] = '-';
        previousWasDash = true;
      }
    }

    if (length > 0 && buffer[length - 1] == '-')
    {
      length--;
    }

    return length == 0 ? "player" : new string(buffer[..length]);
  }

  private static uint StableIdentifierSuffix(string userId)
  {
    const uint offset = 2166136261;
    const uint prime = 16777619;
    uint hash = offset;

    foreach (char character in userId)
    {
      hash ^= character;
      hash *= prime;
    }

    return hash;
  }

  private static string ResolveDeathSource(TelemetryEventRecord telemetryEvent)
  {
    if (telemetryEvent.Metadata.TryGetValue("damageSource", out string? damageSource))
    {
      return damageSource;
    }

    return MetadataValueOrDefault(telemetryEvent, "reason", "unknown");
  }

  private static string ResolveBossName(TelemetryEventRecord telemetryEvent)
  {
    if (telemetryEvent.Metadata.TryGetValue("bossName", out string? bossName))
    {
      return bossName;
    }

    return telemetryEvent.Area ?? "Unknown boss";
  }

  private static decimal ReadEnergyDropped(TelemetryEventRecord telemetryEvent)
  {
    if (
      telemetryEvent.Metadata.TryGetValue("energyDropped", out string? energy)
      && decimal.TryParse(energy, NumberStyles.Number, CultureInfo.InvariantCulture, out decimal parsed)
    )
    {
      return parsed;
    }

    return 0;
  }

  private static double AverageAreaCompletionSeconds(IEnumerable<TelemetryEventRecord> events)
  {
    var durations = events
      .Where(telemetryEvent => string.Equals(telemetryEvent.EventId, "area_complete", StringComparison.Ordinal))
      .Select(ReadDurationSeconds)
      .Where(duration => duration is not null)
      .Select(duration => duration!.Value)
      .ToList();

    return durations.Count == 0 ? 0 : durations.Average();
  }

  private static double? ReadDurationSeconds(TelemetryEventRecord telemetryEvent)
  {
    if (
      telemetryEvent.Metadata.TryGetValue("durationSeconds", out string? value)
      && double.TryParse(value, NumberStyles.Float, CultureInfo.InvariantCulture, out double duration)
    )
    {
      return duration;
    }

    return null;
  }

  private static string MetadataValueOrDefault(
    TelemetryEventRecord telemetryEvent,
    string key,
    string fallback
  )
  {
    return telemetryEvent.Metadata.TryGetValue(key, out string? value) ? value : fallback;
  }

  private static int CountEvents(IEnumerable<TelemetryEventRecord> events, string eventId)
  {
    return events.Count(telemetryEvent => string.Equals(telemetryEvent.EventId, eventId, StringComparison.Ordinal));
  }

  private static int SecondsBetween(DateTimeOffset from, DateTimeOffset to)
  {
    return (int)Math.Round((to - from).TotalSeconds, MidpointRounding.AwayFromZero);
  }
}
