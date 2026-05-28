# Telemetry Data Dictionary

Kept the public sample schema close to the production telemetry shape while making the values deterministic and safe to publish.

## Core Table

`public.telemetry_events` is an append-style event table for local and sample Postgres databases.

| Column | Type | Meaning |
| --- | --- | --- |
| `id` | `bigint identity` | Local surrogate key for deterministic ordering inside fixtures. |
| `user_id` | `text` | Sanitized player identifier, such as `anon:aurora-probe` or `steam:sample-1001`. |
| `steam_id` | `text null` | Sanitized Steam-style alias when a sample player represents a Steam account. Never store real numeric Steam ids in public data. |
| `session_id` | `text` | Stable session identifier used to group timeline events. |
| `session_num` | `integer` | Client-side run/session count for the sanitized player. |
| `build_version` | `text` | Game build that emitted the event. |
| `platform` | `text` | One of `windows`, `linux`, `macos`, or `editor`. |
| `client_ts` | `timestamptz` | Timestamp from the game client. |
| `server_ts` | `timestamptz` | Timestamp assigned by the receiving database/API. |
| `event_id` | `text` | Event family identifier, for example `enemy_killed` or `long_frame`. |
| `area` | `text null` | Game area or encounter context. |
| `value` | `numeric null` | Event-specific numeric value, such as frame milliseconds or damage amount. |
| `metadata` | `jsonb` | Sanitized structured event details. Values must be public-safe. |
| `inserted_at` | `timestamptz` | Local insert timestamp for the sample database. |

## Event Families

| Family | Event ids | Primary use |
| --- | --- | --- |
| Session lifecycle | `session_start`, `session_end` | Session table, duration, and timeline boundaries. |
| Area flow | `area_start`, `area_complete` | Area pacing, completion rates, shield/hull exit health. |
| Encounters | `encounter_start`, `encounter_cleared` | Encounter pacing and clear-rate analysis. |
| Kills and rewards | `enemy_killed`, `energy_collected` | Enemy pressure, reward flow, and kill breakdowns. |
| Damage and deaths | `player_damage`, `death` | Death sources, damage pressure, and balancing. |
| Boss flow | `boss_encounter_start`, `boss_phase_change`, `boss_damage`, `boss_defeated` | Boss detail pages and combat timelines. |
| Diagnostics | `long_frame`, `error` | Performance and reliability investigations. |

## Metadata Keys

Common metadata keys used by the sample data:

- `playerAlias`: Public display alias for sample dashboards.
- `startReason`, `endReason`: Session lifecycle context.
- `route`, `checkpoint`: Area path context.
- `encounterId`, `spawnCount`, `clearReason`: Encounter context.
- `enemyType`, `weapon`, `energyDropped`: Kill breakdown dimensions.
- `pickupType`, `source`: Reward or source details.
- `frameMs`, `scene`, `sampleReason`: Long-frame diagnostics.
- `durationSeconds`, `shieldEndPercent`, `hullEndPercent`: Area completion metrics.
- `damageSource`, `shieldPercent`, `hullPercent`, `reason`: Damage and death details.
- `severity`, `category`, `messageHash`, `stackHash`: Redacted error diagnostics.
- `bossName`, `fromPhase`, `toPhase`: Boss-event context.

## Views

- `public.v_session_summary`: one row per session with counts, duration, first/last area, and total collected energy.
- `public.v_balance_per_area`: area/build/platform balance rollups for completion, kills, deaths, long frames, and exit health.
- `public.v_kill_breakdown`: enemy type and weapon breakdowns by build, platform, and area.
- `public.v_damage_sources`: damage and death source counts by build, platform, and area.
