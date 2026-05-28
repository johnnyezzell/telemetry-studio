# Public Telemetry Redaction Notes

Public fixtures must be generated or redacted before they enter this repository.

## Rules

- Replace real `user_id` values with deterministic aliases such as `anon:aurora-probe`.
- Replace real `steam_id` values with nonnumeric aliases such as `sample-steam-1001`.
- Replace session identifiers with deterministic `sample-session-*` values.
- Hash or bucket stack traces, exception messages, machine names, and file paths into public labels such as `sample-stack-0003`.
- Keep timing, event family, area, platform, and balancing dimensions realistic enough for dashboard work.
- Do not include Supabase URLs, anon keys, service-role keys, JWTs, raw exports, email addresses, machine usernames, or numeric Steam ids.

## Future Import Checklist

1. Export only the columns needed by Telemetry Studio.
2. Run a deterministic anonymization step before writing fixtures.
3. Scan the output for credential-like strings and 17-digit Steam-id-like numbers.
4. Re-run the API test suite so the seed coverage and public-safety checks pass.
5. Review any new metadata keys in `db/DATA_DICTIONARY.md`.

## Automated Safety Check

Added `npm run sample-data:check`. The check scans public database artifacts and app settings for raw Steam IDs, Supabase URLs, service-role markers, JWT-looking tokens, API-key labels, password assignments, email addresses, and local user paths. A release is not ready if this command fails.
