# Skill: Supabase backend

Applies from `feature/04-server-rules`. The contract is section 7 of the [design](../../docs/specs/2027-01-01-dots-game-design.md).

* The server decides. A function checks the caller, runs the Blood module and commits in one row-locked database function.
* No rules in TypeScript or SQL. The clock and the offers to finish are rules too: they live in `packages/judge/session.blood`. SQL only keeps rooms consistent and decides which of two commands came first.
* Every command has a unique `command_id` and an `expected_version`. Repeating a command is safe.
* Functions have three layers: transport (Zod; one address per function, the body says the `action`), domain, data. No `any`.
* `./scripts/check-server.sh` builds the judge and tests the function in Deno. `npx supabase@3.8.0 start`, then `./scripts/check-server-local.sh` checks the running server: database tests, accounts, rooms and whole matches. After a change in Blood build the module again with `./scripts/build-server.sh`.
* The local ports start with 55, so another local project can run beside this one.
* Package versions are exact in `deno.json`, and `deno.lock` is committed.
* Row-level security on every table. Clients read only their own matches and never write directly.
* The game itself does not use Realtime yet: it asks for the match again and again, see [`0008`](../../docs/decisions/0008-online-client.md). The next three points are for clients that do.
* A client joins the channel first and then asks for the whole match. A move may arrive before that answer: keep the newer moves, but take the seat and the names from the answer. After any 5xx send the command again with the same id: a command that comes while the process of a function is being replaced is answered with a 500 or a 503.
* The access token of the player goes with every join of a channel, also when the connection comes back. With `supabase-js` pass the `accessToken` option: a token set once with `setAuth(token)` is forgotten at the next join, and the player is refused as a stranger.
* The first join after a project has been asleep may fail with `MissingPartition`. Try again after a second; do not show an error.
* The hosted project is `remotes.prod` in `supabase/config.jsonc`. A release deploys it by itself, see [`0012`](../../docs/decisions/0012-publishing.md). By hand: `./scripts/build-server.sh`, then `npx supabase@3.8.0` with `db push`, `config push` and `functions deploy --use-api`, each with `--remote=<project_id>`. Look at the output of `db push --dry-run` first. Signing in is done by the owner. A hosted project allows 30 new accounts an hour from one address, which is three runs of `play-online.sh`.
* Nothing runs in the background. The queue moves when a waiting game asks (every 3 seconds; after 15 seconds of silence it is dropped), and a player is online while the game looks at the lobby (every 20 seconds; 45 seconds of silence means offline).
* `./scripts/play-online.sh` plays whole matches with computer players. It also works with a hosted project: set `API_URL` and `PUBLISHABLE_KEY`.
* In the hosted project public channels are switched off: Realtime settings, "Allow public access to channels". Our own channels were closed to strangers anyway, but anybody could open channels of their own and use up the limits.
* Realtime channels are private. Clients may send presence only. Messages are sent with `realtime.send` in the same transaction that writes the change.
* SQL refuses with `private.refuse('reason')`; the function turns it into an answer with that reason. Any other database error is ours and becomes a 500.
* Accounts are anonymous and hold only a name. Anonymous players have the `authenticated` role, so a policy must always name the owner.
* Supabase opens new tables and functions to everybody. A migration first revokes everything, then grants what is needed.
* The player comes from the sign-in (`ctx.userClaims.id`), never from the request.
* Schema changes are migrations. `dev` is local Docker, `prod` is changed only by a release and with the owner's permission.
* Secret keys never reach a client or a log.
