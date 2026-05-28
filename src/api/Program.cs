using TelemetryStudio.Api.Analytics;
using TelemetryStudio.Api.Endpoints;
using TelemetryStudio.Api.Health;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddTelemetryAnalytics(builder.Configuration);
builder.Services.AddTelemetryStudioHealth();

WebApplication app = builder.Build();

if (app.Environment.IsDevelopment())
{
  app.MapOpenApi();
}

app.MapTelemetryHealth();
app.MapTelemetryVersion();
app.MapTelemetryAnalytics();

app.Run();

public partial class Program;
