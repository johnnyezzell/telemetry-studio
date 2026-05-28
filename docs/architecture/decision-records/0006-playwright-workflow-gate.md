# ADR 0006 - Playwright Workflow Gate

Status: Accepted  
Date: 2026-05-27

## Context

Telemetry Studio workflows depend on navigation, filters, tables, timelines, drilldown context, URL state, empty states, and visible error handling. Unit tests alone do not prove those workflows work together.

## Decision

Use Playwright for e2e tests and require Playwright coverage for every completed user workflow.

## Consequences

- Must scaffold Playwright and a shell smoke test.
- Each workflow phase must add e2e coverage for the completed path.
- CI must run Playwright and preserve useful failure artifacts.
- E2E tests should focus on user workflows, not implementation details.

