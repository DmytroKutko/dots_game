# Skill: Supabase backend

Applies from `feature/04-server-rules`. The contract is section 7 of the [design](../../docs/specs/2027-01-01-dots-game-design.md).

* The server decides. A function checks the caller, runs the Blood module and commits in one row-locked database function.
* No rules in TypeScript or SQL.
* Every command has a unique `command_id` and an `expected_version`. Repeating a command is safe.
* Functions have three layers: transport (Hono, Zod), domain, data. No `any`.
* Row-level security on every table. Clients read only their own matches and never write directly.
* Realtime channels are private. Clients may send presence only.
* Accounts are anonymous and hold only a name.
* Schema changes are migrations. `dev` is local Docker, `prod` is changed only by a release and with the owner's permission.
* Secret keys never reach a client or a log.
