# ADR 0001 - Angular 20 Frontend

Status: Accepted  
Date: 2026-05-27

## Context

Telemetry Studio needs a modern, typed, component-oriented frontend that can support dense analytics workflows, URL-driven filters, drilldowns, tables, timelines, charts, and long-lived maintainability.

## Decision

Use Angular 20.x as the frontend target.

The web app must use strict TypeScript, standalone Angular patterns where appropriate, feature-first organization, colocated unit tests, and typed API contracts. Do not silently upgrade the project to Angular 21 or later during the initial implementation phases.

## Consequences

- Must scaffold an Angular 20-compatible workspace.
- Package versions must remain compatible with Angular 20.x.
- Tests must cover first-party Angular behavior at 100% coverage.
- Angular code should follow the Angular style guide and keep templates simple enough to test and maintain.

