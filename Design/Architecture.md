# Architecture

Telemetry Studio is a dashboard application with an Angular frontend, a .NET Core API, and Supabase Postgres as the source telemetry store. The app should keep database access server-side, publish clean API contracts to the UI, and include sanitized sample data for open-source use.

## System Context

```mermaid
flowchart LR
    Game["Game Client"] -->|batched inserts| Supabase["Supabase Postgres"]
    Supabase -->|read-only SQL| Api[".NET Core API"]
    Api -->|typed JSON| Web["Angular Web App"]
    Api --> Cache["Optional cache / rollups"]
    Api --> Logs["App Insights / structured logs"]
    Web --> User["Developer / Designer"]
```

## Primary Stack

- Angular + TypeScript for the web client.
- PrimeNG for the Angular UI component library.
- ASP.NET Core Web API for read-only telemetry access, aggregation, caching, and auth boundaries.
- Supabase Postgres for production telemetry and local sample data.
- SQL views and API-level projections for metrics that need to remain explainable.
- Azure Static Web Apps or Azure App Service for hosting, Azure Key Vault for secrets, and Application Insights for observability.

## Data Source

The current game telemetry model is centered on `public.telemetry_events`.

Important event columns:

- `user_id`, `steam_id`, `session_id`, `session_num`
- `build_version`, `platform`
- `client_ts`, `server_ts`
- `event_id`, `area`, `value`, `metadata`

Existing analysis views to reuse first:

- `v_session_summary`: one row per session with duration, event count, kills, hits, encounters, deaths, and energy collected.
- `v_balance_per_area`: area/build/platform balance samples such as shield and hull end percentages.
- `v_kill_breakdown`: kills and energy by enemy type, area, and build.
- `v_damage_sources`: damage source counts and totals by area and build.

Raw `telemetry_events` remains necessary for timelines, boss detail, area pacing, exception investigation, and any drilldown that depends on `metadata`.

## Application Layers

The Angular app should be a thin client with rich interaction, not a SQL client in disguise.

- `dashboard`: high-level KPI cards, trend charts, build/platform mix, and "needs attention" callouts.
- `sessions`: searchable session table with persisted filters and sort state.
- `session-detail`: event timeline, area segments, combat summaries, performance markers, and raw event drawer.
- `players`: player/session history, playtime, platform/build mix, deaths, progression, and recent anomalies.
- `diagnostics`: exceptions, errors, long frames, platform regressions, and build comparisons.
- `design-insights`: area pacing, boss balance, death sources, enemy pressure, and drop-off points.

The .NET API should own:

- Database connection and read-only credentials.
- Query parameter validation.
- SQL projections and aggregation.
- Response shaping into UI-specific DTOs.
- Caching for expensive aggregate queries.
- Redaction/anonymization for exported or public sample data.
- Audit-friendly logging without writing sensitive payloads.

## API Shape

Initial endpoints:

- `GET /api/overview?from=&to=&build=&platform=`
- `GET /api/sessions?from=&to=&player=&build=&platform=&area=&hasDeaths=&hasErrors=&minDuration=&maxDuration=&page=&pageSize=`
- `GET /api/sessions/{sessionId}`
- `GET /api/sessions/{sessionId}/timeline`
- `GET /api/players/{userId}`
- `GET /api/diagnostics/errors?from=&to=&build=&platform=`
- `GET /api/diagnostics/long-frames?from=&to=&build=&platform=&area=`
- `GET /api/design/area-pacing?from=&to=&build=&platform=`
- `GET /api/design/death-sources?from=&to=&build=&platform=&area=`

Favor explicit endpoints over a generic "run query" API. That keeps the public project easier to understand and safer to deploy.

## Security Model

- The browser never receives Supabase service keys or direct database credentials.
- Production reads use a least-privilege database role.
- Public repo data is generated or sanitized.
- Player identifiers are display aliases in the UI; raw `steam_id` values are hidden by default.
- Any export workflow should default to redacted identifiers.
- API logs should include request ids, route names, timings, and result counts, not raw metadata payloads.

## Proposed Repo Structure

```text
telemetry-studio/
  src/
    web/                 # Angular app
    api/                 # ASP.NET Core API
    shared/              # Shared API contracts or generated TypeScript clients
  db/
    migrations/          # Public/sample schema and views
    seeds/               # Sanitized sample telemetry
    queries/             # Reference SQL used by API endpoints
  docs/
    design/              # Product and architecture notes
    api/                 # Endpoint contracts and examples
    operations/          # Deployment and secret-management notes
  tests/
    api/
    web/
    e2e/
```

This current `Design` folder can later move into `docs/design` when the repo is scaffolded.

## Testing Strategy

- Unit tests for API query builders, validators, DTO mappers, and redaction helpers.
- API integration tests against a seeded local Postgres or Supabase-compatible fixture.
- Angular component tests for filters, tables, timeline rendering, empty states, and error states.
- Playwright end-to-end tests for the main paths: overview to session detail, diagnostics drilldown, and player history.
- Snapshot-style checks for generated sample datasets so public examples remain deterministic.

## Release Readiness

Added the quality gate executable in CI and locally. The GitHub Actions workflow installs dependencies, verifies formatting and linting, runs Angular and .NET tests, enforces 100% first-party coverage, scans public telemetry fixtures for secret-like or identifying values, runs Playwright against deterministic API/web startup, and verifies production build output.

Coverage artifacts are split by toolchain but summarized together:

- Angular Karma coverage: `src/web/coverage/web/lcov.info`
- .NET OpenCover coverage: `coverage/api/coverage.opencover.xml`
- Merged summary: `coverage/coverage-summary.md`

Deployment is documented as an Azure App Service plan for the API plus either Azure Static Web Apps or an App Service static site for the Angular build. Secrets belong in Azure Key Vault or app settings, API logging should flow to Application Insights, and the browser boundary remains API-only.
