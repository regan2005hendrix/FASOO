# Migration version repair

The applied base migration remains `20261106_fasoo_schema.sql`. The historical
address and signup migrations now use the unused legacy versions `20261108`
and `20261109`, after the base and avatar migrations and before the delivery
migration. Their SQL contents are unchanged. Keeping the same eight-digit
width matters: appending digits to `20261106` would sort those filenames before
`20261106_fasoo_schema.sql`, putting dependent SQL before the base schema.

Run `node scripts/check-migrations.mjs` to check for duplicate versions. GitHub
Actions runs the same check on migration changes. This validates filenames;
it does not execute SQL or certify that all migrations replay successfully.

## Existing production database

Read-only inspection on November 21 2026 found these applied versions:

- `20261106` — fasoo_schema
- `20261120065619` — server_security_rate_limits
- `20261120071203` — harden_customer_writes_and_security_limits

The address columns are still NOT NULL with no defaults, whereas the historical
address migration relaxes both constraints and adds default coordinates. The
signup function and trigger exist, but newer security migrations replaced the
old permissive profile INSERT policy. Therefore neither historical fix should
be blindly replayed or marked fully applied.

Merging this filename repair alone does not change the live database. Do not
run a blanket remote `db push --include-all` or reset production to reconcile
the historical files: doing so could replay old permission changes after newer
hardening or alter address behaviour. Never mark the address migration applied
when its changes are absent.

Before any future database deployment, compare the complete local history with
the actual target schema and migration records. Reconcile manually applied or
superseded changes individually, using a schema baseline if appropriate. A
history-only repair is suitable only when the intended effects have been
verified. Test the chosen reconciliation on an isolated copy first. This PR
does not perform that broader reconciliation or change customer data.

## Fresh installations

Validate the full sequence on a disposable local Supabase database before using
it for a fresh installation. This repair removes the duplicate-version blocker;
it is not evidence that unrelated SQL dependencies or seed data are error-free.

Reference: https://supabase.com/docs/guides/deployment/database-migrations
