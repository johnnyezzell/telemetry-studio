namespace TelemetryStudio.Api.Analytics;

public interface ITelemetryAnalyticsService
{
  Task<OverviewResponse> GetOverviewAsync(AnalyticsFilter filter, CancellationToken cancellationToken);

  Task<SessionListResponse> SearchSessionsAsync(SessionSearchQuery query, CancellationToken cancellationToken);

  Task<SessionDetailResponse?> GetSessionDetailAsync(string sessionId, CancellationToken cancellationToken);

  Task<SessionTimelineResponse?> GetSessionTimelineAsync(string sessionId, CancellationToken cancellationToken);

  Task<PlayerDetailResponse?> GetPlayerDetailAsync(string playerId, CancellationToken cancellationToken);

  Task<DiagnosticEventListResponse> GetDiagnosticErrorsAsync(
    DiagnosticQuery query,
    CancellationToken cancellationToken
  );

  Task<DiagnosticEventListResponse> GetDiagnosticLongFramesAsync(
    DiagnosticQuery query,
    CancellationToken cancellationToken
  );

  Task<BuildRegressionResponse> GetBuildRegressionsAsync(
    AnalyticsFilter filter,
    CancellationToken cancellationToken
  );

  Task<AreaPacingResponse> GetAreaPacingAsync(
    DesignInsightQuery query,
    CancellationToken cancellationToken
  );

  Task<DeathSourcesResponse> GetDeathSourcesAsync(
    DesignInsightQuery query,
    CancellationToken cancellationToken
  );
}
