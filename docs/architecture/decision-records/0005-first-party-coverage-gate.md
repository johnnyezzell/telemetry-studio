# ADR 0005 - First-Party Coverage Gate

Status: Accepted  
Date: 2026-05-27

## Context

Telemetry Studio is intended to be both a serious internal tool and a public example project. Bugs in mappers, filters, redaction helpers, query builders, and UI state derivation can lead to misleading analysis or accidental data exposure.

## Decision

Require 100% unit-test coverage for first-party production code as a local and CI release gate.

First-party code is defined in the [Engineering Quality Charter](../../engineering/quality-charter.md#first-party-coverage-definition).

## Consequences

- Must configure coverage gates from the first code commit.
- Every later phase must add or update tests with the feature implementation.
- Exclusions must be narrow, explicit, and justified.
- A phase is not accepted if first-party coverage can fall below 100% without failing the quality suite.

