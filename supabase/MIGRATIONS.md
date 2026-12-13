# Supabase migrations

This repository uses imperative SQL migrations in `supabase/migrations/`. The
Supabase CLI is pinned as a development dependency, so use `npx supabase` from
the repository root to run the version in `package-lock.json`.

## One-time setup

Install the project's dependencies and verify the CLI version:

```sh
npm ci
npx supabase --version
```

The version should be `3.4.0`, the exact version pinned in `package.json`.
Since CLI 3.x, database commands target the **local** database unless you
pass `--remote`, which selects the project linked by `supabase link`. The 2.x
`--linked` and `--local` flags are no longer used.

Authenticate the CLI, then link this checkout
to the Supabase project. Use the project reference from the Supabase dashboard;
it is not a secret.

```sh
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
```

The link command may prompt for the database password. Do not put database
passwords, access tokens, or service-role keys in source files or commit them.
For automated CLI use, set `SUPABASE_ACCESS_TOKEN` to a scoped access token in
the environment or CI secret store.

## Create and test a migration

Create each migration with the CLI so it receives the expected timestamped
filename. Add the SQL to the generated file, then review it before applying.

```sh
npx supabase migration new <descriptive_name>
```

The local Supabase stack requires Docker. The pgTAP tests also run in CI on
every pull request (the `database` job in `.github/workflows/pr-checks.yml`,
D-086), so running them locally is optional but quicker for feedback. The
RLS test suite runs against a local database; do not run fixture tests against
the production project.

```sh
npx supabase start
npx supabase db reset
npx supabase test db
npx supabase stop
```

`db reset` (without `--remote`) recreates the local database and applies all migrations.
Use it only when discarding local database state is acceptable. The application
does not require Docker for the remote migration workflow.

## Apply to the linked project

First inspect the pending changes with a dry run. Apply only after confirming
that the listed migrations are expected:

```sh
npx supabase db push --remote --dry-run --skip-vault
npx supabase db push --remote --skip-vault
```

Check the migration history afterward:

```sh
npx supabase migration list --remote
```

These commands operate on the project linked by `supabase link` (`--remote`).
Without `--remote` they target the local database instead. Never skip the
dry run for a remote push. Schema changes should be committed as migrations;
use the dashboard to inspect data, not to make untracked production schema
changes.

## Regenerate TypeScript database types

After applying a schema migration, regenerate the types from the linked
project's `public` schema and run the TypeScript check:

```sh
npx supabase gen types typescript --remote --schema public > src/types/database.ts
npm run typecheck
```

For local development, leave out `--remote` after applying the
migrations locally. Commit the generated file with the migration that changed
the schema.
