# Engineering Quality Charter

Status: Accepted  
Phase: Architecture and Quality Charter  
Applies to: All Telemetry Studio phases after this file lands

## Purpose

Telemetry Studio must be useful for real playtest telemetry work and credible as a public GitHub example. This charter defines the non-negotiable engineering standards for the Angular web app, ASP.NET Core API, Supabase/Postgres data boundary, tests, coverage, Playwright workflows, and public sample-data safety.

No code phase may proceed unless it acknowledges this charter in its implementation notes, pull request, or phase handoff.

## Platform Decisions

- Frontend target: Angular 20.x. Do not silently upgrade to Angular 21 or later.
- UI library: PrimeNG Community with PrimeIcons and the PrimeNG theme system.
- Backend target: ASP.NET Core Web API.
- Telemetry source: Supabase/Postgres, read through the API only.
- Browser boundary: the web app never receives Supabase service keys, direct database credentials, or private telemetry access.
- E2E tool: Playwright.

The accepted decision records live in [docs/architecture/decision-records](../architecture/decision-records/README.md).

## Application Standards

- Keep modules feature-focused: overview, sessions, session detail, players, diagnostics, design insights, API endpoints, data access, contracts, and shared test helpers.
- Apply DRY principles only when duplication is real and meaningful. Do not create speculative abstractions.
- Use typed contracts across API responses, frontend models, query parameters, and sample-data builders.
- Enable TypeScript strict mode and avoid `any` except at explicit, tested trust boundaries.
- Enable nullable reference types in .NET.
- Keep ASP.NET Core handlers thin and move validation, query shaping, mapping, caching, redaction, and business rules into tested services.
- Use async I/O and pass `CancellationToken` through database and long-running API work.
- Use structured logging with route names, request ids, timings, and result counts. Do not log sensitive telemetry payloads.
- Keep reusable UI components semantic to the product, such as `SessionTable`, `MetricCard`, `EventTimeline`, and `PlayerSummary`.

## First-Party Coverage Definition

First-party code is any source authored for Telemetry Studio that changes product behavior, safety, data shape, validation, user experience, build behavior, or release behavior.

First-party frontend code includes:

- Angular components, routes, guards, resolvers, services, stores, pipes, directives, utilities, mappers, validators, and API clients under `src/web`.
- Frontend configuration that contains product logic, route behavior, environment validation, theme behavior, or testable build behavior.

First-party backend code includes:

- ASP.NET Core endpoints, controllers, services, validators, options, DTO mappers, query builders, repositories, caching policies, redaction helpers, logging helpers, and health checks under `src/api`.
- Shared contracts or generated-client inputs authored in `src/shared`.

First-party data and tooling code includes:

- Sample-data generators, redaction checks, schema validation helpers, query helpers, release scripts, CI helper scripts, and any custom task runner code.
- SQL views, stored procedures, and migrations that contain product query logic, validated through integration tests or deterministic query tests when direct unit coverage is not practical.

Test code, generated output, third-party code, and static documentation are not first-party production code.

## Coverage Gate

All first-party production code must maintain 100% coverage before a phase is accepted.

- Frontend coverage must be 100% for statements, branches, functions, and lines where the Angular test tooling reports those metrics.
- Backend coverage must be 100% for lines and branches where the .NET coverage tooling reports those metrics.
- Custom scripts and data-safety helpers must have unit tests before they are used as release gates.
- A phase is not complete if coverage can drop below 100% without failing locally and in CI.

## Allowed Coverage Exclusions

Coverage exclusions are allowed only when they are explicit, narrow, and documented with a short rationale near the exclusion or in coverage configuration.

Allowed exclusions:

- Generated files that are reproducible from checked-in source.
- Framework bootstrap code with no product branch logic.
- Static metadata, constants-only files, and declarative configuration with no behavior.
- Database migrations where behavior is covered by integration tests or deterministic schema checks.
- Third-party or vendored files.
- Defensive branches that cannot be triggered in supported runtime paths, only when the rationale names the invariant that makes them unreachable.

Not allowed:

- Excluding code because it is inconvenient to test.
- Excluding mappers, validators, query builders, redaction logic, API clients, route logic, or UI state derivation.
- Broad path-level exclusions that hide first-party behavior.

## Test Standards

- Unit tests are required for every first-party production code path.
- API integration tests must cover database-facing behavior against seeded local Postgres or a Supabase-compatible fixture.
- Angular component tests must cover filters, tables, timeline rendering, empty states, error states, and interaction states as those features land.
- Playwright tests are required for every completed user workflow, starting with smoke coverage once the shell exists.
- Playwright tests must preserve drilldown context, URL filter behavior, and visible error handling for completed flows.
- Failing tests should produce useful artifacts in CI, including Playwright traces or screenshots when available.

## Public Data Safety

Telemetry Studio may be open sourced, but real telemetry must remain private.

- Do not commit real player-identifying telemetry.
- Do not commit raw `steam_id` values, private user identifiers, production Supabase URLs, service keys, access tokens, or secret-like configuration.
- Public sample data must be deterministic, sanitized, and safe to regenerate.
- Player identifiers in public fixtures must be aliases or generated ids.
- Metadata payloads in public fixtures must be reviewed for accidental identifiers, local paths, machine names, and free-text notes.
- Exports must default to redacted identifiers.
- The API must shape telemetry into UI-specific DTOs rather than exposing raw database rows by default.

## Phase Acknowledgement

Every implementation phase after Phase 00 should state:

1. Which parts of this charter the phase exercised.
2. Which first-party files were added or changed.
3. Which coverage exclusions, if any, were used and why.
4. Which Playwright workflows were added or updated.
5. How public-data safety was preserved.
