# ADR 0002 - PrimeNG UI Library

Status: Accepted  
Date: 2026-05-27

## Context

Telemetry Studio is a data-heavy analytics tool. It needs tables, date filters, selects, tags, tabs, drawers, dialogs, charts, skeletons, tooltips, and compact forms more than custom marketing visuals.

## Decision

Use PrimeNG Community as the primary Angular UI library, with PrimeIcons and PrimeNG themes. Use PrimeNG Chart and Chart.js for MVP charting, and consider a specialized visualization library later only if the timeline or graphing needs outgrow standard charts.

## Consequences

- Must install Angular 20-compatible PrimeNG packages.
- The app shell must not mix Angular Material components into the UI layer.
- Product styling should live in a small theme layer for color, density, spacing, typography, and status semantics.
- Components should stay semantic to the product instead of becoming generic library wrappers.

