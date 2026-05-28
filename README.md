# Telemetry Studio

Telemetry Studio is a full-stack analytics dashboard for exploring game play telemetry. It is intended to be useful as an internal tool and safe to publish as an open-source project.

This repository provides the CI, coverage, and release-readiness pass. The current backend exposes health, version, overview, sessions, player detail, diagnostics, and design insight endpoints over deterministic public sample telemetry, and the web app provides query-backed dashboard, session, player, diagnostics, and balance-analysis workflows. CI now runs formatting, linting, unit/integration tests, 100% coverage gates, sample-data safety checks, Playwright e2e, and production build smoke checks.

## Start Here

- [Design Overview](./Design/README.md)
- [Architecture](./Design/Architecture.md)
- [UI Library Decision](./Design/UI-Library-Decision.md)
- [Quality Charter](./docs/engineering/quality-charter.md)
- [Architecture Decision Records](./docs/architecture/decision-records/README.md)
- [Deployment Plan](./DEPLOYMENT.md)
- [Contribution Guide](./CONTRIBUTING.md)

## Local Setup

Prerequisites:

- Node.js 22.12 or later with npm 10 or later.
- .NET SDK 9.x.
- Chromium dependencies for Playwright. The install command below fetches the browser binary; Linux CI uses Playwright's dependency installer.

Install everything from the repository root:

```sh
npm run install
```

Run the API and web app for local development from the repository root:

```sh
npm start
```

This starts the API at `http://127.0.0.1:5150` and the Angular client at `http://127.0.0.1:4200`. You can override the defaults with `TELEMETRY_STUDIO_API_URL`, `TELEMETRY_STUDIO_WEB_HOST`, and `TELEMETRY_STUDIO_WEB_PORT`.

Or run the two processes manually:

```sh
dotnet run --project src/api/TelemetryStudio.Api.csproj --urls http://127.0.0.1:5150
npm run start --prefix src/web
```

Open `http://127.0.0.1:4200`. The Angular dev server proxies `/api` to `http://127.0.0.1:5150`.

## Configuration

Local and CI runs use the deterministic in-memory sample telemetry provider:

```json
{
  "TelemetryDatabase": {
    "Provider": "Sample",
    "ConnectionString": ""
  }
}
```

Production should set `TelemetryDatabase:Provider` to `Postgres` only when a least-privilege read connection is available through environment configuration or secret storage. Browser code must continue to call the API and must never receive Supabase or Postgres credentials.

## Current API

- `GET /api/health`
- `GET /api/version`
- `GET /api/overview`
- `GET /api/sessions`
- `GET /api/sessions/{sessionId}`
- `GET /api/sessions/{sessionId}/timeline`
- `GET /api/players/{userId}`
- `GET /api/diagnostics/errors`
- `GET /api/diagnostics/long-frames`
- `GET /api/diagnostics/build-regressions`
- `GET /api/design/area-pacing`
- `GET /api/design/death-sources`
- `GET /openapi/v1.json` in development

## Current Web Shell

- Query-backed dashboard metrics for player/session totals, playtime, combat, diagnostics, build mix, platform mix, duration trend, and attention signals.
- Session explorer with URL-backed filters, sortable table columns, paging, status tags, and drilldown links.
- Session detail timeline with summary metrics, area segments, category filters, event anchors, and a redacted metadata drawer.
- Player roster and player detail views with alias-first identity, build/platform mix, anomalies, and session history.
- Diagnostics workspace with filtered error rows, long-frame rows, build regression deltas, and timeline-anchor drilldowns.
- Design insights workspace with area pacing, drop-off indicators, death sources, enemy kill breakdown, and boss summaries.
- Dashboard, sessions, session detail, player detail, diagnostics, and design insights routes.
- PrimeNG app frame with responsive navigation, status strip, and local API health link.
- Shared metric card, filter bar, state panel, status tag, and event category tag components.
- Typed Angular API client contracts for the ASP.NET Core analytics endpoints.

## Quality Commands

The full local quality suite is:

```sh
npm run format:check
npm run lint
npm run test
npm run coverage
npm run sample-data:check
npm exec --prefix tests/e2e -- playwright install chromium
npm run e2e
npm run build:production
```

`npm run coverage` produces frontend coverage under `src/web/coverage/`, backend OpenCover output under `coverage/api/`, and a merged Markdown summary at `coverage/coverage-summary.md`. All first-party coverage gates are set to 100%.

## Quality Gate

All changes must acknowledge the quality charter:

- Angular 20.x frontend with strict TypeScript.
- PrimeNG as the selected Angular UI library.
- ASP.NET Core API mediating all browser access to Supabase/Postgres telemetry.
- Typed contracts, nullable .NET, DRY feature-focused modules, and small testable units.
- 100% first-party unit-test coverage as a release gate.
- Playwright e2e coverage for every completed user workflow.
- No real player-identifying telemetry or private credentials in the public repository.
