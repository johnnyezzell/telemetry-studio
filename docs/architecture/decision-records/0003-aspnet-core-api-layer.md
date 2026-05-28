# ADR 0003 - ASP.NET Core API Layer

Status: Accepted  
Date: 2026-05-27

## Context

Telemetry Studio needs a backend boundary that protects private telemetry credentials, validates query parameters, shapes raw data into UI-specific DTOs, supports caching, and provides audit-friendly logging.

## Decision

Use ASP.NET Core Web API as the backend API layer between the Angular app and Supabase/Postgres.

The API owns database connections, read-only credentials, validation, SQL projections, aggregation, response shaping, caching, redaction, and structured logging.

## Consequences

- Browser code must never connect directly to private Supabase credentials.
- API endpoints should be explicit and workflow-oriented, not a generic "run query" surface.
- Handlers should stay thin and delegate product logic to tested services.
- Nullable reference types, async I/O, cancellation tokens, typed options, DTOs, and structured logging are required.

