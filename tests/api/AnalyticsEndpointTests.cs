using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using TelemetryStudio.Api.Analytics;

namespace TelemetryStudio.Api.Tests;

public sealed class AnalyticsEndpointTests : IClassFixture<WebApplicationFactory<Program>>
{
  private readonly WebApplicationFactory<Program> factory;

  public AnalyticsEndpointTests(WebApplicationFactory<Program> factory)
  {
    this.factory = factory;
  }

  [Fact]
  public async Task VersionEndpointReturnsApiVersion()
  {
    using HttpClient client = factory.CreateClient();

    ApiVersionResponse? response = await client.GetFromJsonAsync<ApiVersionResponse>(
      "/api/version",
      CancellationToken.None
    );

    Assert.NotNull(response);
    Assert.Equal("Telemetry Studio API", response.Service);
    Assert.Equal("Development", response.Environment);
    Assert.NotEqual("0.0.0", response.Version);
  }

  [Fact]
  public async Task OpenApiDocumentIsAvailableInDevelopment()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage response = await client.GetAsync("/openapi/v1.json", CancellationToken.None);

    Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
  }

  [Fact]
  public async Task OverviewEndpointReturnsFilteredSampleData()
  {
    using HttpClient client = factory.CreateClient();

    OverviewResponse? overview = await client.GetFromJsonAsync<OverviewResponse>(
      "/api/overview?build=v0.6.1-alpha&platform=linux",
      CancellationToken.None
    );

    Assert.NotNull(overview);
    Assert.Equal(1, overview.Totals.SessionCount);
    Assert.Equal(14, overview.Totals.EventCount);
    Assert.Contains(overview.Areas, area => area.Area == "Dread Halo");
  }

  [Fact]
  public async Task OverviewEndpointReturnsValidationProblemForBadFilter()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage response = await client.GetAsync(
      "/api/overview?platform=console",
      CancellationToken.None
    );

    Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
  }

  [Fact]
  public async Task SessionsEndpointReturnsPagedResults()
  {
    using HttpClient client = factory.CreateClient();

    SessionListResponse? sessions = await client.GetFromJsonAsync<SessionListResponse>(
      "/api/sessions?page=1&pageSize=2&sort=startedAt&direction=desc",
      CancellationToken.None
    );

    Assert.NotNull(sessions);
    Assert.Equal(4, sessions.TotalCount);
    Assert.Equal(2, sessions.Items.Count);
    Assert.Equal("sample-session-draco-004", sessions.Items[0].SessionId);
  }

  [Fact]
  public async Task SessionsEndpointReturnsValidationProblemForBadPaging()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage response = await client.GetAsync(
      "/api/sessions?pageSize=101",
      CancellationToken.None
    );

    Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
  }

  [Fact]
  public async Task SessionDetailEndpointReturnsDetail()
  {
    using HttpClient client = factory.CreateClient();

    SessionDetailResponse? detail = await client.GetFromJsonAsync<SessionDetailResponse>(
      "/api/sessions/sample-session-basilisk-002",
      CancellationToken.None
    );

    Assert.NotNull(detail);
    Assert.Equal("Basilisk", detail.Summary.Player.DisplayName);
    Assert.Contains(detail.NotableEvents, telemetryEvent => telemetryEvent.EventId == "boss_defeated");
  }

  [Fact]
  public async Task SessionDetailEndpointReturnsNotFoundForMissingSession()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage response = await client.GetAsync("/api/sessions/missing", CancellationToken.None);

    Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
  }

  [Fact]
  public async Task SessionDetailEndpointReturnsValidationProblemForUnsafeSessionId()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage response = await client.GetAsync("/api/sessions/bad%20id", CancellationToken.None);

    Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
  }

  [Fact]
  public async Task SessionTimelineEndpointReturnsTimeline()
  {
    using HttpClient client = factory.CreateClient();

    SessionTimelineResponse? timeline = await client.GetFromJsonAsync<SessionTimelineResponse>(
      "/api/sessions/sample-session-aurora-001/timeline",
      CancellationToken.None
    );

    Assert.NotNull(timeline);
    Assert.Equal(13, timeline.Events.Count);
    Assert.Equal(326, timeline.Events[^1].ElapsedSeconds);
    Assert.Contains(timeline.Events, telemetryEvent => telemetryEvent.Category == "combat");
  }

  [Fact]
  public async Task SessionTimelineEndpointReturnsNotFoundForMissingSession()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage response = await client.GetAsync(
      "/api/sessions/missing/timeline",
      CancellationToken.None
    );

    Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
  }

  [Fact]
  public async Task SessionTimelineEndpointReturnsValidationProblemForUnsafeSessionId()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage response = await client.GetAsync(
      "/api/sessions/bad%20id/timeline",
      CancellationToken.None
    );

    Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
  }

  [Fact]
  public async Task PlayerEndpointReturnsHistoryForSafeLookupId()
  {
    using HttpClient client = factory.CreateClient();
    SessionListResponse? sessions = await client.GetFromJsonAsync<SessionListResponse>(
      "/api/sessions?player=Citrine",
      CancellationToken.None
    );

    Assert.NotNull(sessions);
    string playerId = Assert.Single(sessions.Items).Player.LookupId;
    PlayerDetailResponse? player = await client.GetFromJsonAsync<PlayerDetailResponse>(
      $"/api/players/{playerId}",
      CancellationToken.None
    );

    Assert.NotNull(player);
    Assert.Equal("Citrine", player.Player.DisplayName);
    Assert.Equal(1, player.SessionCount);
    Assert.False(player.IdentifierPolicy.RawIdentifierAvailable);
  }

  [Fact]
  public async Task PlayerEndpointReturnsNotFoundAndValidationProblems()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage missing = await client.GetAsync("/api/players/missing", CancellationToken.None);
    using HttpResponseMessage invalid = await client.GetAsync("/api/players/bad%20id", CancellationToken.None);

    Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
  }

  [Fact]
  public async Task DiagnosticEndpointsReturnFilteredEventsAndRegressions()
  {
    using HttpClient client = factory.CreateClient();

    DiagnosticEventListResponse? errors = await client.GetFromJsonAsync<DiagnosticEventListResponse>(
      "/api/diagnostics/errors?build=v0.6.1-alpha&platform=macos&area=Void%20Garden",
      CancellationToken.None
    );
    DiagnosticEventListResponse? longFrames = await client.GetFromJsonAsync<DiagnosticEventListResponse>(
      "/api/diagnostics/long-frames?area=Titans%20Shadow",
      CancellationToken.None
    );
    BuildRegressionResponse? regressions = await client.GetFromJsonAsync<BuildRegressionResponse>(
      "/api/diagnostics/build-regressions",
      CancellationToken.None
    );

    Assert.NotNull(errors);
    Assert.Equal("sample-session-citrine-003", Assert.Single(errors.Items).SessionId);
    Assert.NotNull(longFrames);
    Assert.Equal(51.250m, Assert.Single(longFrames.Items).Value);
    Assert.NotNull(regressions);
    Assert.Contains(regressions.Builds, build => build.BuildVersion == "v0.6.2-alpha" && build.DeathDelta == -1);
  }

  [Fact]
  public async Task DiagnosticEndpointReturnsValidationProblemForBadFilter()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage errors = await client.GetAsync(
      "/api/diagnostics/errors?platform=console",
      CancellationToken.None
    );
    using HttpResponseMessage longFrames = await client.GetAsync(
      "/api/diagnostics/long-frames?platform=console",
      CancellationToken.None
    );
    using HttpResponseMessage regressions = await client.GetAsync(
      "/api/diagnostics/build-regressions?platform=console",
      CancellationToken.None
    );

    Assert.Equal(HttpStatusCode.BadRequest, errors.StatusCode);
    Assert.Equal(HttpStatusCode.BadRequest, longFrames.StatusCode);
    Assert.Equal(HttpStatusCode.BadRequest, regressions.StatusCode);
  }

  [Fact]
  public async Task DesignInsightEndpointsReturnPacingAndCombatRows()
  {
    using HttpClient client = factory.CreateClient();

    AreaPacingResponse? pacing = await client.GetFromJsonAsync<AreaPacingResponse>(
      "/api/design/area-pacing?area=Dread%20Halo",
      CancellationToken.None
    );
    DeathSourcesResponse? deathSources = await client.GetFromJsonAsync<DeathSourcesResponse>(
      "/api/design/death-sources",
      CancellationToken.None
    );

    Assert.NotNull(pacing);
    Assert.Equal("Dread Halo", Assert.Single(pacing.Areas).Area);
    Assert.NotNull(deathSources);
    Assert.Contains(deathSources.DeathSources, source => source.Source == "LaserDrone");
    Assert.Contains(deathSources.Bosses, boss => boss.BossName == "Dread Halo");
  }

  [Fact]
  public async Task DesignInsightEndpointReturnsValidationProblemForBadFilter()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage areaPacing = await client.GetAsync(
      "/api/design/area-pacing?area=bad/area",
      CancellationToken.None
    );
    using HttpResponseMessage deathSources = await client.GetAsync(
      "/api/design/death-sources?area=bad/area",
      CancellationToken.None
    );

    Assert.Equal(HttpStatusCode.BadRequest, areaPacing.StatusCode);
    Assert.Equal(HttpStatusCode.BadRequest, deathSources.StatusCode);
  }
}
