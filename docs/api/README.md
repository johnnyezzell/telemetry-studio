# API Notes

Kept the read-only analytics contracts and adds CI/release gates around deterministic public sample telemetry. Browser code must continue to call this API instead of connecting directly to Supabase/Postgres credentials.

## System Endpoints

- `GET /api/health` returns API health status.
- `GET /api/version` returns service/version/environment metadata.
- `GET /openapi/v1.json` is available in development.

## Analytics Endpoints

- `GET /api/overview?from=&to=&build=&platform=`
- `GET /api/sessions?from=&to=&player=&build=&platform=&area=&hasDeaths=&hasErrors=&minDuration=&maxDuration=&page=&pageSize=&sort=&direction=`
- `GET /api/sessions/{sessionId}`
- `GET /api/sessions/{sessionId}/timeline`
- `GET /api/players/{userId}`
- `GET /api/diagnostics/errors?from=&to=&build=&platform=&area=`
- `GET /api/diagnostics/long-frames?from=&to=&build=&platform=&area=`
- `GET /api/diagnostics/build-regressions?from=&to=&build=&platform=`
- `GET /api/design/area-pacing?from=&to=&build=&platform=&area=`
- `GET /api/design/death-sources?from=&to=&build=&platform=&area=`

Supported platforms are `windows`, `linux`, `macos`, and `editor`. Session sorting supports `startedAt`, `durationSeconds`, `eventCount`, `killCount`, `deathCount`, and `errorCount` with `asc` or `desc` direction.

Timeline events include category values for `lifecycle`, `area`, `encounter`, `combat`, `death`, `boss`, `error`, and `performance`.

Player responses expose safe lookup ids, display aliases, linked-account flags, play history, and a policy message instead of raw identifiers. Diagnostic rows include session ids and timeline anchors for drilldown. Design responses expose area pacing, drop-off, death-source, enemy-kill, and boss summary rows.

Responses expose UI-focused DTOs with display aliases and linked-account flags. Raw `user_id`, `steam_id`, database credentials, and private configuration values are not returned. Raw metadata is redacted and capped before it reaches the browser.

## Release Safety

CI runs `npm run sample-data:check` to scan public database artifacts and app settings for raw Steam IDs, Supabase URLs, service-role markers, JWT-looking tokens, API-key labels, password assignments, email addresses, and local user paths. Keep new fixtures deterministic and update `db/DATA_DICTIONARY.md` plus `db/REDACTION.md` when metadata keys change.
