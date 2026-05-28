# ADR 0007 - Sanitized Public Sample Data

Status: Accepted  
Date: 2026-05-27

## Context

Telemetry Studio will analyze real playtest data, but the repository is intended to be safe for public GitHub release. Real player identifiers, raw telemetry payloads, and credentials must not leak through fixtures, logs, examples, screenshots, or exports.

## Decision

Require deterministic sanitized sample data for public examples. Public data must be generated or redacted, stable across runs, and checked for real identifiers and secret-like values.

## Consequences

- Must create public-safe schema and seed data.
- Any sample-data generator or redaction checker must be tested.
- Public fixtures must use aliases or generated ids instead of raw player identifiers.
- Export workflows must default to redacted identifiers.
- CI must eventually include a sample-data safety check before public release.
