using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using TelemetryStudio.Api.Health;

namespace TelemetryStudio.Api.Tests;

public sealed class HealthEndpointTests : IClassFixture<WebApplicationFactory<Program>>
{
  private readonly WebApplicationFactory<Program> factory;

  public HealthEndpointTests(WebApplicationFactory<Program> factory)
  {
    this.factory = factory;
  }

  [Fact]
  public async Task HealthEndpointReturnsOkPayload()
  {
    using HttpClient client = factory.CreateClient();

    using HttpResponseMessage response = await client.GetAsync("/api/health", CancellationToken.None);
    HealthResponse? payload = await response.Content.ReadFromJsonAsync<HealthResponse>(
      cancellationToken: CancellationToken.None
    );

    Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    Assert.NotNull(payload);
    Assert.Equal("ok", payload.Status);
    Assert.Equal("Telemetry Studio API", payload.Service);
  }
}
