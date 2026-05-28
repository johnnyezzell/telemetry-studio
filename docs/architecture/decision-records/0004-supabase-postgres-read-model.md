# ADR 0004 - Supabase/Postgres Read Model

Status: Accepted  
Date: 2026-05-27

## Context

Production telemetry already lands in Supabase Postgres, centered on `public.telemetry_events` and supporting analysis views such as `v_session_summary`, `v_balance_per_area`, `v_kill_breakdown`, and `v_damage_sources`.

## Decision

Use Supabase/Postgres as the telemetry source of record. Telemetry Studio reads production data through least-privilege API-side database access and exposes shaped JSON DTOs to the Angular app.

## Consequences

- The API may reuse existing views first, then add query projections where needed for timelines, diagnostics, area pacing, and design insights.
- Raw telemetry remains available server-side for drilldowns, but the UI receives typed response models.
- Local and public development must use sanitized deterministic data, not private production telemetry.
- Database-facing behavior needs integration tests against seeded local Postgres or a Supabase-compatible fixture.
