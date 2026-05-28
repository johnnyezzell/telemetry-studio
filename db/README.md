# Database Workspace

Provides the public-safe local telemetry foundation: schema, views,
reference queries, deterministic seed data, and redaction guidance.

- `migrations/001_create_telemetry_foundation.sql` - local/sample Postgres table, indexes, and analysis views.
- `queries/` - reference SQL used by API endpoints.
- `seeds/001_seed_public_sample_telemetry.sql` - deterministic reset script for sanitized sample telemetry.
- `DATA_DICTIONARY.md` - column, event-family, metadata, and view definitions.
- `REDACTION.md` - rules for future imports from private telemetry exports.

To reset a local database:

```sh
psql "$TELEMETRY_STUDIO_DATABASE_URL" \
  -f db/migrations/001_create_telemetry_foundation.sql \
  -f db/seeds/001_seed_public_sample_telemetry.sql
```
