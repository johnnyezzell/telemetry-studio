# Deployment Plan

Telemetry Studio is currently release-ready for public sample telemetry and CI validation. Production deployment should keep the browser/API/database boundary intact.

## Recommended Azure Shape

- Web: Azure Static Web Apps for the Angular production build in `src/web/dist/web/browser`.
- API: Azure App Service running the published ASP.NET Core API from `artifacts/api-publish`.
- Secrets: Azure Key Vault references or App Service application settings.
- Logs: Application Insights for API request logs, dependency failures, and health checks.
- Database: Supabase/Postgres reached only from the API through a least-privilege read role.

Azure App Service can host both the static web output and API if a single-service deployment is preferred, but Static Web Apps plus App Service keeps the frontend CDN and API runtime concerns clearer.

## Environment Configuration

The public sample configuration uses:

```json
{
  "TelemetryDatabase": {
    "Provider": "Sample",
    "ConnectionString": ""
  }
}
```

Production should set:

- `TelemetryDatabase:Provider=Postgres`
- `TelemetryDatabase:ConnectionString=<least-privilege-read-connection>`
- `ASPNETCORE_ENVIRONMENT=Production`

Do not put database credentials in Angular environment files, checked-in JSON, Playwright config, or static assets.

## Build Artifacts

Create production artifacts from a clean checkout:

```sh
npm run ci:install
npm run coverage
npm run sample-data:check
npm run build:production
```

The production build smoke check verifies the Angular index and API publish assembly before deployment.

## Operational Checks

- `GET /api/health` should return healthy before routing traffic.
- `GET /api/version` should expose the deployed service version/environment metadata.
- Application Insights should capture route names, request ids, timings, status codes, and result counts without raw metadata payloads.
- Any import path from private telemetry to public fixtures must follow `db/REDACTION.md` and pass `npm run sample-data:check`.
