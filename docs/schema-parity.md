# Live schema comparison (read-only)

Issue #9 asks for a check that the live Supabase project matches the repository. The repository has **five** migrations, applied in filename order:

1. `20261126120000_init.sql` — tables, RLS, catalog data, private `portfolio` bucket
2. `20261126235500_harden_function_grants.sql` — take trigger functions off the API
3. `20261127001500_rls_perf.sql` — rewrite policies to avoid per-row function calls, add indexes
4. `20261127013000_public_read_split.sql` — public style and image reads that work for signed-out visitors
5. `20261127013001_portfolio_integrity.sql` — server-only image writes, bind storage path, immutable metadata

A comment on issue #1 recorded only the first two as applied to the owner's project, in late November 2026. Whether the last three are on that project has not been checked. This file does not apply them.

## What to run

Open the Supabase SQL editor on the project you want to compare (prefer a staging copy; this script only reads, but it is still a production-adjacent action). Paste the whole of `supabase/checks/schema-parity.sql` and run it.

The result is a table: `check_id`, `expected`, `observed`, `passed`. Every row should have `passed = true`. A `false` row is a gap. `observed` tells you what the database has. Do not "fix" a gap by editing the live database from memory; apply the missing migration file (owner decision) or open a pull request if the repository is wrong.

The script contains only `SELECT` (plus `WITH`). It does not `INSERT`, `UPDATE`, `DELETE`, `GRANT`, `REVOKE`, `CREATE`, `DROP`, or `ALTER`.

## What the checks cover

| Check | Meaning |
|---|---|
| `tables_present` / `tables_rls_enabled` | The ten public tables exist and all have row-level security on. |
| `policies_present` / `no_extra_public_policies` | Exactly the 19 policy names left after all five migrations. |
| `forbidden_image_write_policies_absent` | The old artist insert/update/delete policies on `portfolio_images` are gone. |
| `functions_present` / `triggers_present` / `indexes_present` | The seven functions, seven triggers, and nine indexes named in the migrations. |
| `cities_exact` / `styles_exact` / `zips_counts` | Two cities, 14 styles, 103 ZIP codes (101 Phoenix, 2 Fort Walton Beach). |
| `portfolio_bucket` | Bucket `portfolio` is private, 1.5 MiB, `image/webp` only. |
| `storage_portfolio_policies_absent` | Direct artist or public writes to storage objects are gone (the app uses the service role). |
| `is_admin_execute_authenticated_only` | `is_admin()` is executable by signed-in users, not by `anon` or `public`. |
| `trigger_functions_not_on_api` | Trigger functions are not executable by API roles (the second migration). |
| `portfolio_images_no_insert_or_delete_for_api_roles` | Anon and authenticated cannot insert or delete image rows (the fifth migration). |
| `listing_and_image_default_pending` | New listings and images default to `pending`. |

## What this does not cover

- **Behaviour of RLS** (an artist cannot read another artist's bookings, a guest cannot approve a listing, and so on). That is `tests/rls.integration.test.ts`. It inserts and deletes fixture rows. **Do not run it against the live project.** Run it in CI, or against a disposable database.
- **Whether any real artist rows exist**, or whether production secrets are set on the host.
- **Storage object bytes** (it checks the bucket settings and policies, not each file).
- **Auth settings** (site URL, redirect allowlist, SMTP). Those are in `docs/password-recovery.md` once that pull request merges, and in issue #9.

## After it passes

Record the result on issue #9: the project ref (not the keys), the time, the commit SHA of the migrations you compared against, and whether every row passed. If a later migration is missing, applying it is an owner decision. The fifth file will refuse to run if existing image paths do not match `user_id/image_id.webp`; that refusal is intentional.
