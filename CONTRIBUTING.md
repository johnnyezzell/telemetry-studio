# Contributing

Telemetry Studio keeps a high bar because it is both a real Studio Serotina tool and a public example project.

## Before Opening a Pull Request

Run the same checks that CI runs:

```sh
npm run ci:install
npm run format:check
npm run lint
npm run test
npm run coverage
npm run sample-data:check
npm exec --prefix tests/e2e -- playwright install chromium
npm run e2e
npm run build:production
```

## Coverage Bar

First-party code must stay at 100% coverage for every metric reported by the relevant toolchain:

- Angular: statements, branches, functions, and lines.
- .NET: lines and branches.
- Tooling helpers under `tools/`: lines, branches, and functions through Node's test runner.

Coverage exclusions must be narrow, explicit, and limited to bootstrap, generated, third-party, or configuration-only code with no product behavior.

## Public Data Safety

Do not commit real player telemetry, Steam IDs, Supabase URLs, service-role keys, JWTs, access tokens, email addresses, local user paths, or raw private exports. Public fixtures must remain deterministic and sanitized. `npm run sample-data:check` is a release gate, not an optional cleanup step.

## Design and Architecture Fit

Keep browser code on the API boundary. Keep API contracts explicit and typed. Prefer focused feature modules, small tested helpers, and PrimeNG controls that make dense analytics workflows easy to scan.
