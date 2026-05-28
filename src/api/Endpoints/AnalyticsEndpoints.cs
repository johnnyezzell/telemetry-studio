using Microsoft.AspNetCore.Mvc;
using TelemetryStudio.Api.Analytics;

namespace TelemetryStudio.Api.Endpoints;

public static class AnalyticsEndpoints
{
  public static IEndpointRouteBuilder MapTelemetryAnalytics(this IEndpointRouteBuilder endpoints)
  {
    endpoints
      .MapGet("/api/overview", GetOverviewAsync)
      .WithName("GetTelemetryOverview")
      .WithTags("Analytics")
      .Produces<OverviewResponse>()
      .ProducesValidationProblem()
      .WithOpenApi();

    endpoints
      .MapGet("/api/sessions", SearchSessionsAsync)
      .WithName("SearchTelemetrySessions")
      .WithTags("Sessions")
      .Produces<SessionListResponse>()
      .ProducesValidationProblem()
      .WithOpenApi();

    endpoints
      .MapGet("/api/sessions/{sessionId}", GetSessionDetailAsync)
      .WithName("GetTelemetrySession")
      .WithTags("Sessions")
      .Produces<SessionDetailResponse>()
      .Produces<ProblemDetails>(StatusCodes.Status404NotFound)
      .ProducesValidationProblem()
      .WithOpenApi();

    endpoints
      .MapGet("/api/sessions/{sessionId}/timeline", GetSessionTimelineAsync)
      .WithName("GetTelemetrySessionTimeline")
      .WithTags("Sessions")
      .Produces<SessionTimelineResponse>()
      .Produces<ProblemDetails>(StatusCodes.Status404NotFound)
      .ProducesValidationProblem()
      .WithOpenApi();

    endpoints
      .MapGet("/api/players/{userId}", GetPlayerDetailAsync)
      .WithName("GetTelemetryPlayer")
      .WithTags("Players")
      .Produces<PlayerDetailResponse>()
      .Produces<ProblemDetails>(StatusCodes.Status404NotFound)
      .ProducesValidationProblem()
      .WithOpenApi();

    endpoints
      .MapGet("/api/diagnostics/errors", GetDiagnosticErrorsAsync)
      .WithName("GetTelemetryDiagnosticErrors")
      .WithTags("Diagnostics")
      .Produces<DiagnosticEventListResponse>()
      .ProducesValidationProblem()
      .WithOpenApi();

    endpoints
      .MapGet("/api/diagnostics/long-frames", GetDiagnosticLongFramesAsync)
      .WithName("GetTelemetryLongFrames")
      .WithTags("Diagnostics")
      .Produces<DiagnosticEventListResponse>()
      .ProducesValidationProblem()
      .WithOpenApi();

    endpoints
      .MapGet("/api/diagnostics/build-regressions", GetBuildRegressionsAsync)
      .WithName("GetTelemetryBuildRegressions")
      .WithTags("Diagnostics")
      .Produces<BuildRegressionResponse>()
      .ProducesValidationProblem()
      .WithOpenApi();

    endpoints
      .MapGet("/api/design/area-pacing", GetAreaPacingAsync)
      .WithName("GetTelemetryAreaPacing")
      .WithTags("Design Insights")
      .Produces<AreaPacingResponse>()
      .ProducesValidationProblem()
      .WithOpenApi();

    endpoints
      .MapGet("/api/design/death-sources", GetDeathSourcesAsync)
      .WithName("GetTelemetryDeathSources")
      .WithTags("Design Insights")
      .Produces<DeathSourcesResponse>()
      .ProducesValidationProblem()
      .WithOpenApi();

    return endpoints;
  }

  private static async Task<IResult> GetOverviewAsync(
    HttpRequest request,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<AnalyticsFilter> parsed = TelemetryQueryParser.ParseAnalyticsFilter(request.Query);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    OverviewResponse response = await analytics.GetOverviewAsync(parsed.Value!, cancellationToken);
    TelemetryEndpointLog.OverviewReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Analytics"),
      response.Totals.SessionCount
    );

    return Results.Ok(response);
  }

  private static async Task<IResult> SearchSessionsAsync(
    HttpRequest request,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<SessionSearchQuery> parsed = TelemetryQueryParser.ParseSessionSearch(request.Query);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    SessionListResponse response = await analytics.SearchSessionsAsync(parsed.Value!, cancellationToken);
    TelemetryEndpointLog.SessionsReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Sessions"),
      response.TotalCount
    );

    return Results.Ok(response);
  }

  private static async Task<IResult> GetSessionDetailAsync(
    string sessionId,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<string> parsed = TelemetryQueryParser.ParseSessionId(sessionId);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    SessionDetailResponse? response = await analytics.GetSessionDetailAsync(parsed.Value!, cancellationToken);

    if (response is null)
    {
      return NotFoundSessionProblem();
    }

    TelemetryEndpointLog.SessionDetailReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Sessions"),
      response.Summary.EventCount
    );

    return Results.Ok(response);
  }

  private static async Task<IResult> GetSessionTimelineAsync(
    string sessionId,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<string> parsed = TelemetryQueryParser.ParseSessionId(sessionId);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    SessionTimelineResponse? response = await analytics.GetSessionTimelineAsync(parsed.Value!, cancellationToken);

    if (response is null)
    {
      return NotFoundSessionProblem();
    }

    TelemetryEndpointLog.SessionTimelineReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Sessions"),
      response.Events.Count
    );

    return Results.Ok(response);
  }

  private static async Task<IResult> GetPlayerDetailAsync(
    string userId,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<string> parsed = TelemetryQueryParser.ParsePlayerId(userId);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    PlayerDetailResponse? response = await analytics.GetPlayerDetailAsync(parsed.Value!, cancellationToken);

    if (response is null)
    {
      return Results.NotFound(new ProblemDetails
      {
        Status = StatusCodes.Status404NotFound,
        Title = "Player not found",
        Detail = "No telemetry player matched the supplied id."
      });
    }

    TelemetryEndpointLog.PlayerDetailReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Players"),
      response.SessionCount
    );

    return Results.Ok(response);
  }

  private static async Task<IResult> GetDiagnosticErrorsAsync(
    HttpRequest request,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<DiagnosticQuery> parsed = TelemetryQueryParser.ParseDiagnosticQuery(request.Query);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    DiagnosticEventListResponse response = await analytics.GetDiagnosticErrorsAsync(
      parsed.Value!,
      cancellationToken
    );
    TelemetryEndpointLog.DiagnosticsReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Diagnostics"),
      "errors",
      response.TotalCount
    );

    return Results.Ok(response);
  }

  private static async Task<IResult> GetDiagnosticLongFramesAsync(
    HttpRequest request,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<DiagnosticQuery> parsed = TelemetryQueryParser.ParseDiagnosticQuery(request.Query);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    DiagnosticEventListResponse response = await analytics.GetDiagnosticLongFramesAsync(
      parsed.Value!,
      cancellationToken
    );
    TelemetryEndpointLog.DiagnosticsReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Diagnostics"),
      "long-frames",
      response.TotalCount
    );

    return Results.Ok(response);
  }

  private static async Task<IResult> GetBuildRegressionsAsync(
    HttpRequest request,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<AnalyticsFilter> parsed = TelemetryQueryParser.ParseAnalyticsFilter(request.Query);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    BuildRegressionResponse response = await analytics.GetBuildRegressionsAsync(
      parsed.Value!,
      cancellationToken
    );
    TelemetryEndpointLog.BuildRegressionsReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Diagnostics"),
      response.Builds.Count
    );

    return Results.Ok(response);
  }

  private static async Task<IResult> GetAreaPacingAsync(
    HttpRequest request,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<DesignInsightQuery> parsed = TelemetryQueryParser.ParseDesignInsightQuery(request.Query);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    AreaPacingResponse response = await analytics.GetAreaPacingAsync(parsed.Value!, cancellationToken);
    TelemetryEndpointLog.DesignInsightsReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Design"),
      "area-pacing",
      response.Areas.Count
    );

    return Results.Ok(response);
  }

  private static async Task<IResult> GetDeathSourcesAsync(
    HttpRequest request,
    ITelemetryAnalyticsService analytics,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken
  )
  {
    ParsedQuery<DesignInsightQuery> parsed = TelemetryQueryParser.ParseDesignInsightQuery(request.Query);

    if (!parsed.IsValid)
    {
      return Results.ValidationProblem(parsed.Errors);
    }

    DeathSourcesResponse response = await analytics.GetDeathSourcesAsync(parsed.Value!, cancellationToken);
    TelemetryEndpointLog.DesignInsightsReturned(
      loggerFactory.CreateLogger("TelemetryStudio.Api.Design"),
      "death-sources",
      response.DeathSources.Count
    );

    return Results.Ok(response);
  }

  private static IResult NotFoundSessionProblem()
  {
    return Results.NotFound(new ProblemDetails
    {
      Status = StatusCodes.Status404NotFound,
      Title = "Session not found",
      Detail = "No telemetry session matched the supplied session id."
    });
  }
}
