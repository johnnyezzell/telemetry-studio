# Architecture Decision Records

Recorded the initial Telemetry Studio architecture decisions before production code is scaffolded.

| ADR | Status | Decision |
| --- | --- | --- |
| [0001](./0001-angular-20-frontend.md) | Accepted | Use Angular 20.x for the frontend. |
| [0002](./0002-primeng-ui-library.md) | Accepted | Use PrimeNG as the Angular UI library. |
| [0003](./0003-aspnet-core-api-layer.md) | Accepted | Use ASP.NET Core as the backend API layer. |
| [0004](./0004-supabase-postgres-read-model.md) | Accepted | Use Supabase/Postgres as the telemetry source behind the API. |
| [0005](./0005-first-party-coverage-gate.md) | Accepted | Require 100% first-party unit-test coverage. |
| [0006](./0006-playwright-workflow-gate.md) | Accepted | Require Playwright e2e coverage for completed workflows. |
| [0007](./0007-sanitized-public-sample-data.md) | Accepted | Require deterministic sanitized data for public examples. |

ADRs are binding until superseded by a later accepted ADR.

