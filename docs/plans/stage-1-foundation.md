# Stage 1: Foundation and server. Implementation Plan

**Goal:** a repository with working architecture, rules and bot, and a server on which computer players play whole online matches. Clients start in [stage 2](stage-2-client.md).

**Architecture:** layers are packages and the compiler guards their boundaries. Every feature has state, events, a pure reducer, effects and ports; hosts wire layers with `provide`.

**Tech stack:** Blood 0.0.30, WebAssembly, TypeScript on Deno for the server shell, Supabase (local in Docker), GitHub Actions.

**Spec:** [`docs/specs/2027-01-01-dots-game-design.md`](../specs/2027-01-01-dots-game-design.md)

## Global constraints

- Blood is pinned to `0.0.30` in `workspace.blood`. Blood's own packages lock to the same tag.
- Packages `store`, `rules`, `bot`, `settings`, `match` are pure: `caps: []`, no host services, no `ui`.
- No texts in screens: from stage 2 they come from `l10n`. Until then a sheet has no texts.
- Fields are 16×12, 24×16 and 32×24 intersections; 2–4 players.
- The sheet is white in both themes; pen colours are those of `design/DESIGN.md`.
- One feature branch per section below, several commits each, pull request into `develop`.
- `./scripts/verify.sh` passes before every push.

## Review focus

1. A move list damaged or out of order on the server: refused with a reason, never a crash.
2. The same command sent twice, or two commands at the same moment: exactly one counts.
3. A move that arrives just before or just after the 60 seconds: the server's clock decides, once.
4. A player who loses the connection and returns: gets the whole current state.
5. Somebody who is not in the match: sees nothing and changes nothing.

---

## Branch `feature/01-foundation`

- [x] `store`: `Store.new(state)`, `Store.send(event, reduce)`, `Store.take() -> Vec<Effect>`; effects come out once and in order.
- [x] `settings`: `Settings`, port `SettingsRepository { load, save }`, `State`, `Event`, `Effect`, `reduce`, `perform`, `tidy(name)`.
- [x] `storage`: `SettingsRepository.File(dir)` with its own file shape; damaged file reported, unknown words become defaults.
- [x] `scripts/check-boundaries.sh`, `scripts/verify.sh`, CI on Linux.
- [x] `AGENTS.md`, `skills/`, decision records 0001–0004.

## Branch `feature/02-rules`

Package `dots.rules`. A point is one number, `y * w + x`. Produces:

```blood
pub struct Sheet { pub w: u64, pub h: u64 }                   // Sheet.small(), Sheet.medium(), Sheet.large()
pub enum Command { Place(u64), Surrender, RunOutOfTime }
pub enum Refusal { Over, NoSuchSeat, NotYourTurn, AlreadyOut, OffTheSheet, Taken, Closed }
pub enum Standing { Absent, Playing, Surrendered, OutOfTime }
pub enum Ending { SheetFull, Agreed, LastStanding }
pub struct Territory { seat, outline, inside, captured, swallowed }
pub struct Outcome { pub territories: Vec<u64>, pub over: bool }   // numbers in Match.territories
pub fn Match.new(sheet: Sheet, players: u64) -> Match
pub fn Match.apply(mut m: Match, seat: u64, command: Command) -> Outcome fails { Refusal }
pub fn Match.agree(mut m: Match)                              // everybody accepted the offer to finish
pub fn Match.winners(m: Match) -> Vec<u64>                    // several on a draw, empty while playing
```

- [x] `sheet`, `position`, `region`, `match`, with a test for every rule in `docs/game-rules.md`.
- [x] Random matches of two, three and four players, checked after every move against a second way to find enclosures.
- [x] Measured: a full 32×24 match of 768 moves takes about 5 ms in a release build on Windows.

## Branch `feature/03-bot`

Package `dots.bot`, depends on `dots.rules`. Produces:

```blood
pub enum Level { Easy, Medium, Hard }
pub fn Bot.new(seed: u64) -> Bot
pub fn Bot.start(mut b: Bot, m: dots.rules.Match, level: Level)
pub fn Bot.step(mut b: Bot, m: dots.rules.Match, work: u64) -> Option<u64>   // `.None`: still thinking
pub fn agrees(m: dots.rules.Match, seat: u64) -> bool
```

`work` counts positions, not time, so the package needs no clock and a game is repeatable.

- [x] Tests: always a legal move; the same seed gives the same move however the work is cut; takes a ready capture; `Medium` and `Hard` save their dots and never step into an empty loop.
- [x] Several bots: one `Bot` per seat, each with its own level.
- [x] Strength, 120 matches on 16×12 with fresh seeds: `Medium` beats `Easy` 107:13, `Hard` beats `Medium` 77:36.
- [x] Measured on 32×24 in a release build on Windows: `Hard` needs 50 ms per move on average and 105 ms at most, in jobs of up to 1 ms.

## Branch `feature/04-server-rules`

- [x] `dots.judge` (pure): a question as JSON in, a verdict as JSON out. It replays the whole match and remembers nothing. `hosts/server` only exports it.
- [x] `supabase/functions/match`: a thin function that checks the shape, asks the judge and answers on the local Supabase. Until `feature/06-matches` only the secret key may ask.
- [x] Only the three sheet sizes are accepted. Nothing in a match depends on the device, so a phone and a browser can play together.
- [x] `hosts/recorder` records eight matches of two to four players; the native build, WebAssembly in Deno and the local Supabase give the same 80 answers. Damaged and reordered lists are refused.
- [x] A full 32×24 match is judged in 4 ms in Deno on the development computer, far below the limit of 100 ms.
- [x] CI builds the module and runs the Deno tests.

## Branch `feature/05-accounts`

- [x] Anonymous sign-in; the same account is reused. Accounts with an email are switched off.
- [x] Migration: `profiles` with only the name, row-level security, no writing for players. A name is unique whatever its capital letters.
- [x] `supabase/functions/profile` sets and changes the name. It is tidied by `dots.settings.tidy`, compiled to WebAssembly, so the game and the server have one rule.
- [x] Tests: two accounts cannot take one name, also at the same moment; nobody reads or writes another profile. They run on a local Supabase, in CI too.

## Branch `feature/06-matches`

- [x] `dots.judge` counts time and offers: 60 seconds for a turn, 30 for an offer, three own turns between offers. Every command carries the server's time, so a match can be replayed with its clock.
- [x] Migration: `rooms`, `room_players`, `matches`, `match_players`, `match_commands`. Players have no access to them at all, only to the functions.
- [x] `supabase/functions/rooms`: create, join by code, leave, choose the sheet, start with 2–4 players. The room closes when the host leaves. One room and one match at a time.
- [x] `supabase/functions/match`: the whole match for a player who returns, and the commands place, surrender, timeout, offer, accept, decline. A command is written only if nothing came before it.
- [x] Private Realtime channels `room:<id>` and `match:<id>`. Players can only show that they are connected; events come from the database alone.
- [x] `scripts/local/matches.ts`: five real accounts. Three play a whole recorded match of 184 moves, about 10 ms each, and it ends exactly like the recorded one. Two wait until the 60 seconds run out.

## Branch `feature/07-lobby`

- [x] Quick match: starts at once with four players, after 30 seconds with two or three. No background job: waiting games ask every few seconds, and the one that asks at the right moment starts the match for all.
- [x] Invitations by name, online status, recently met players. A declined invitation is not repeated for the same room.
- [x] `hosts/player`: the bot as WebAssembly, for computer players only.
- [x] `scripts/play-online.sh`: nine computer players with separate accounts play whole matches of two, three and four through the real functions and Realtime, with lost connections, repeated commands, a surrender and a player who runs out of time. Forged commands are checked by `scripts/local/matches.ts`.
- [x] The same script against a hosted project, `Dots Game Dev` in Frankfurt: three matches at once, about 170 ms for a command.

## Release `v0.1.0`

- [ ] `play-online.sh` passes locally and on the hosted project, and the owner has seen it run.
- [ ] `release/v0.1.0` from `develop`, pull request into `main`, tag and GitHub release.

There is nothing to look at on a screen in this release.
