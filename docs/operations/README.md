# Operations Notes

Added the release-readiness path for public sample telemetry, CI, and Azure deployment planning.

## Local Quality Gate

Run these commands from the repository root before a release or pull request:

```sh
npm run ci:install
npm run format:check
npm run lint
npm run test
npm run coverage
npm run sample-data:check
npm exec --prefix tests/e2e -- playwright install chromium
npm run e2e
npm run build:production
```

Coverage artifacts are written to `src/web/coverage/`, `coverage/api/`, and `coverage/coverage-summary.md`.

## Azure Deployment Notes

- Host the Angular build from `src/web/dist/web/browser` with Azure Static Web Apps, or use Azure App Service if a single hosting plan is preferred.
- Host the ASP.NET Core API with Azure App Service from the `artifacts/api-publish` output.
- Store `TelemetryDatabase:ConnectionString` in Azure Key Vault references or App Service application settings.
- Use `TelemetryDatabase:Provider=Postgres` only for production environments with a least-privilege read connection.
- Route API logs and health signals to Application Insights.
- Keep Supabase/Postgres credentials server-side; browser assets must never contain private telemetry credentials.

See `DEPLOYMENT.md` for the root-level deployment plan.
