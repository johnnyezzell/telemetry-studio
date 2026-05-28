# Telemetry Studio Design

Telemetry Studio is a full-stack analytics dashboard for exploring playtest telemetry. The project should be useful to Studio Serotina day to day and strong enough to serve as a public GitHub example of modern Angular, TypeScript, .NET, SQL, Supabase, Azure, and product-minded UX work.

## Product Thesis

Game telemetry is only useful when it can answer design questions quickly. Telemetry Studio turns raw Supabase events into browsable player, session, performance, and balance views so a developer can move from "something felt off" to "here is the session, area, build, event timeline, and likely fix."

The project should feel like a serious internal tool, not a marketing dashboard. It should favor dense, readable information, fast filtering, clear drilldowns, and explainable queries over decorative visuals.

## Initial Document Set

- [Quality Charter](../docs/engineering/quality-charter.md): required engineering standards, coverage definitions, and public-data safety rules.
- [Architecture Decision Records](../docs/architecture/decision-records/README.md): accepted stack and quality decisions.
- [Architecture](./Architecture.md): system boundaries, data flow, application layers, and proposed repo structure.
- [UI Library Decision](./UI-Library-Decision.md): the recommended Angular component library and the reasoning behind it.

## MVP Experience

The first usable version should include:

- Overview dashboard with player, session, duration, build, platform, kill, death, and performance summary metrics.
- Session explorer with date range, player, build, platform, area, duration, error, death, and long-frame filters.
- Session detail timeline showing lifecycle, area, encounter, combat, death, boss, error, and performance events.
- Player detail view with total playtime, session count, recent builds, platform mix, progression signals, deaths, and performance issues.
- Diagnostics view for exceptions, long frames, build regressions, and platform-specific problems.
- Design insights view for area pacing, enemy pressure, boss balance, death sources, and drop-off points.

## Design Principles

- Make common questions one or two clicks away.
- Preserve drilldown context as the user moves from overview to session to event details.
- Prefer typed summaries and well-named metrics over exposing raw database shape in the UI.
- Show exact timestamps in the user's local timezone, with UTC available where precision matters.
- Make filters shareable through URLs so bugs, balance questions, and playtest notes can link to evidence.
- Keep private telemetry private; public examples must use sanitized seed data.

## Non-Goals

- Replacing Supabase as the telemetry store.
- Exposing direct browser access to private Supabase service credentials.
- Building a generic BI clone.
- Shipping real player-identifying data in the open-source repository.

## Working Name

Use `Telemetry Studio` for product-facing docs and `telemetry-studio` for package, repo, and service names.
