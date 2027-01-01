# Skill: Supabase backend

Applies from `feature/04-server-rules`. The contract is section 7 of the [design](../../docs/specs/2027-01-01-dots-game-design.md).

* The server decides. A function checks the caller, runs the Blood module and commits in one row-locked database function.
* No rules in TypeScript or SQL.
* Every command has a unique `command_id` and an `expected_version`. Repeating a command is safe.
* Functions have three layers: transport (Zod, and Hono once a function has several routes), domain, data. No `any`.
* `./scripts/check-server.sh` builds the judge and tests the function in Deno. `npx supabase@3.8.0 start`, then `./scripts/check-server-local.sh` asks the running function. After a change in Blood build the module again with `./scripts/build-judge.sh`.
* The local ports start with 55, so another local project can run beside this one.
* Package versions are exact in `deno.json`, and `deno.lock` is committed.
* Row-level security on every table. Clients read only their own matches and never write directly.
* Realtime channels are private. Clients may send presence only.
* Accounts are anonymous and hold only a name.
* Schema changes are migrations. `dev` is local Docker, `prod` is changed only by a release and with the owner's permission.
* Secret keys never reach a client or a log.
