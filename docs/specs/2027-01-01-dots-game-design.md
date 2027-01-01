# Dots Game: design

Status: approved by the owner on 2027-01-01.

## 1. Intent

Build «Крапки» as one cross-platform game in the Blood language: Windows desktop, web and Android, playable offline and online. The project is also material for a YouTube video about Blood in practice, so every important choice and every workaround must be explainable: what was done, why, and what else was possible.

### Goals

1. The same design and **all** animations on all three platforms.
2. Modes: versus one to three bots, each with its own level, several players on one device, quick online match, online room with friends.
3. Clean Architecture with explicit state management and dependency injection, and game rules written once for every client and the server.
4. Serverless backend on Supabase with `dev` and `prod`.
5. Several interface languages.
6. Four stages, each ending in something that can be run and shown.

### Non-goals

iOS, Linux and macOS builds; accounts with email or social sign-in; Firebase; ratings, chat, ads, purchases; store publication (the APK is distributed through GitHub Releases).

### Anti-goals

- A second copy of the rules in another language.
- Losing or simplifying an animation on one platform without telling the owner.
- Hiding Blood's limits. A workaround is fine, an undocumented one is not.

## 2. Verified facts and limits

Checked on 2027-01-01 with Blood 0.0.30:

| Fact | State |
| --- | --- |
| A `service` with swappable `layer`s, an event-driven store and file storage with in-memory tests | verified |
| A package without declared access cannot provide host services or call an undeclared package | verified: the compiler refuses it |
| Blood modules build to WebAssembly without imports and run in Deno | verified |
| Same module inside a deployed Supabase Edge Function | not tried |
| Blood UI in a browser: `ui.web` exists, draws strokes and triangles with WebGPU, and has a Canvas 2D fallback | source read, not run |
| Blood UI on Android: `ui.android` exists (Vulkan, Java `BloodView`, API 28+), `android-arm64` only | source read, not run |
| Blood WebSocket client exists (`pkg/http`), and `tls.awslc` ships Windows x64 and Android arm64 archives | source read, not run |
| A ready localisation package | none found |

Blood is early pre-alpha with no compatibility promise, and its TLS and cryptography packages are declared unaudited. This is acceptable for an experiment. The game stores no sensitive data and never asks for a password.

**Version policy.** The owner wants the newest Blood. The exact version is pinned in the package manifests and in CI. At the start of each stage, upgrade to the latest release, run every check, and record what broke. Never upgrade in the middle of a stage without need.

## 3. Approaches to the backend

| Approach | For | Against |
| --- | --- | --- |
| **A. Blood rules in WebAssembly inside thin TypeScript Edge Functions (chosen by the owner)** | Rules exist once; Supabase gives sign-in, database and realtime; no server to run | A small TypeScript layer remains; a binary boundary to maintain |
| B. Everything in TypeScript | Most familiar | Complex capture rules written twice and kept in parity by tests |
| C. Own server fully in Blood | 100 % Blood | Not serverless; sign-in, rooms and hosting built by hand; unaudited cryptography on the server |

## 4. Architecture

Clean Architecture with the layers as packages, so that the compiler itself guards the boundaries. Dependencies point inwards only.

```text
dots_game/
├── workspace.blood
├── packages/
│   ├── store/       # State management: event in, state changes, effects out. Pure.
│   ├── rules/       # Domain: field, capture, score, turn order, end of match. Pure.
│   ├── bot/         # Domain: three levels. Pure, depends on rules.
│   ├── settings/    # Feature: player's choices. Pure: entities, port, state, use cases.
│   ├── match/       # Feature: a match on this device, later online. Pure.
│   ├── lobby/       # Feature: quick match, rooms, invitations (stage 3). Pure.
│   ├── storage/     # Data: files. Implements ports.
│   ├── online/      # Data: API and Realtime messages. Implements ports (stage 3).
│   ├── l10n/        # Typed texts and plural forms (stage 2). Pure.
│   └── view/        # Presentation: sheet, effects, controls, screens.
├── hosts/           # Composition roots, the only platform-specific code
│   ├── windows/     # window, files, network
│   ├── web/         # WASM entry + small JavaScript shell
│   ├── android/     # shared library + small Java shell, built without Gradle
│   └── server/      # WASM exports of rules for the backend
├── supabase/        # migrations, seed, functions (transport → domain → data)
├── assets/  design/  docs/  scripts/  skills/
└── AGENTS.md
```

### State management

Blood has no BLoC-like library, so `packages/store` is our own, about twenty lines. Every feature follows one shape:

- `State`: one struct with everything the feature shows.
- `Event`: what happened (a click, a loaded file, an answer from the server).
- `reduce(mut State, Event) -> Vec<Effect>`: the only place where state changes. Pure, so tests need no window, network or clock.
- `Effect`: work for the outside world, as plain data.
- `perform(Effect) -> Event needs { Port }`: the use case. It calls a port and returns the result as an event.

`Store` keeps the state and the queue of effects and hands each effect out once.

### Dependency injection

The language has it built in, so no container library is needed. A `service` is the port and lives in the feature. A `layer` is an implementation and lives in a data package. A host wires them in `main` with `provide { ... }`; a missing implementation is a compile error, not a crash. Tests provide other layers the same way.

### Rules of the structure

- Pure packages declare `caps: []`. The compiler then refuses host access they provide themselves and every undeclared package. `scripts/check-boundaries.sh` adds what the compiler allows: a pure package may not ask for host services in `needs`.
- Time and random seeds are passed in as values.
- Data packages have their own file and network shapes (DTO) and convert them to domain types.
- Errors are typed per port (`fails { SettingsError }`). Data packages translate system errors; features decide what the player sees.
- `view` only draws state and sends events. The layout class (`wide`, `tablet`, `phone`) comes from the viewport size, not from the platform.
- A host contains only window, lifecycle, sockets and wiring. Any logic found in a host moves inwards.

### Libraries

| Need | Choice |
| --- | --- |
| Interface and motion | `ui`, `ui.web`, `ui.android`, `ui.tokens`, `motion` |
| State management | own `dots.store` |
| Dependency injection | language: `service`, `layer`, `provide` |
| Network | `http` with its WebSocket client, `tls.awslc`, `crypto.awslc` |
| JSON, logs | `std.json`, `std.Log` |
| Property tests | `verify` |
| Backend functions | Hono, Zod, `supabase-js` |

All Blood packages are first-party and pinned to the compiler version. Anything more needs the owner's agreement.

### Decision records

`docs/decisions/NNNN-title.md`, one page each: problem, options, choice, why, price, when to revisit. Every workaround gets one. They are the source for the video.

## 5. Look and motion

- `design/DESIGN.md` and `design/screens` define layouts.
- `docs/motion.md`, written before the screens, lists every animation (dot drop, ink ring, contour drawing, hatching, hollow pop, "+N", rolling scores, pills, staggered rows, ink trail, splash, screen wipe, title letters, celebration and the rest) with duration and easing. Each platform is accepted against this list.
- The desktop build has a scripted offscreen mode that renders a named scene at a given frame to a PNG. CI compares these frames with approved pictures from this repository. Web and Android are compared by eye with side-by-side captures.
- Touch: a tap places a tentative dot, then «Підтвердити хід» or «Скасувати»; pinch zooms, drag moves, a minimap shows the visible part. Mouse: hover highlight and immediate placement. The ink trail follows a finger while it is down.
- «Спокійні» effects mode stays, and turns on by default when the system asks for reduced motion.
- Target: 60 frames per second with four players on 24×16 on the Poco X8 Pro Max.

## 6. Rules

`docs/game-rules.md` is the source of truth. Settled here and recorded there:

- Free points inside captured territory are closed for everybody.
- A player who surrendered or ran out of time in a 3–4 player match is out: the dots and score stay, turns no longer come, nothing more is captured, and the player cannot win.
- A match against bots has one to three of them. Each bot has its own level: easy, medium or hard. Two to four players in total, as in every mode.

New for online play:

- Every online turn has 60 seconds, the same for all. Turns are never skipped: whoever runs out of time loses, as in chess. With two players the match ends, with more the others play on. There is no timer versus bots or on one device.
- A disconnected player may return while the match lasts. The match is not paused.
- An offer to finish does not stop the clock or the play. It expires after 30 seconds. Every other active player must accept; silence, also from a disconnected player, is a refusal. A player may repeat an offer only after three more own turns.

## 7. Online play

**Identity.** One anonymous Supabase account per device, created silently on first online use and reused afterwards. It stores only the player's name, which is unique so that friends can find it and can be changed. Names that differ only in capital letters are the same name; a name has at most 20 characters and nothing invisible. No email, password or anything else. Removing the game or its data loses the account.

**Authority.** The server decides. A client sends a command with `match_id`, `expected_version` and a unique `command_id`; the function loads the match, runs the Blood module, and commits inside one row-locked database function. A repeated `command_id` returns the earlier result; a stale version returns the current state.

**State.** The ordered list of accepted commands is the truth. The module rebuilds the position by replaying it. If a full 32×24 match takes more than 100 ms to replay, add a snapshot. Score and status are also stored as plain columns for lists and for the final result.

**Module interface.** One export takes bytes (field size, players, accepted commands, new command) and returns bytes (accepted or reason, next player, scores, status), plus Blood's own allocation exports. JSON at first; a compact form only if measured to be needed.

**Delivery.** Private Supabase Realtime channels: `match:<id>` and `room:<id>`, readable by members only, and `user:<id>` for invitations. Only the server writes events. Presence shows who is connected. Messages carry the version; on a gap the client fetches the full state. If Realtime is unavailable the client polls every 3 seconds.

**Timer.** The server stores the turn deadline. There is no background process: after the deadline any client in the match sends `timeout`, and the judge compares the server's clock with the turn and applies the rule from section 6. A dot that arrives after the deadline is refused. If nobody is connected, the match stays still and is closed as abandoned on the next access after 24 hours.

**Quick match.** Field 24×16. A match starts at once with four players, or after 30 seconds with two or three. With nobody else, the player may play a local bot match or keep searching.

**Friends.** A room has a six-character code and a link; the host picks the field and starts with 2–4 players. The web link opens the room directly; on Android and Windows the code is typed. The code `KRPK-482` in the designs is sample data. The host can also invite by exact nickname, as the rules and the lobby design require: the lobby lists found and recently met players with their online status, and an invited player who is online sees the invitation in the game. If the host leaves before the start, the room closes.

**Wins.** The counter in the menu is kept on the device and counts wins in all modes, and is not sent anywhere.

**Tables.** `profiles`, `rooms`, `room_players`, `invites`, `queue`, `matches`, `match_players`, `match_commands`. Row-level security on all of them. A player reads only their own profile; everything else goes through functions.

**Client network.** The Realtime message protocol is written once in Blood without sockets. Sockets come from the host: Blood `http` with `tls.awslc` on Windows, the browser's `fetch` and `WebSocket` on web. On Android try Blood's own network first, and use the platform's Java network if that fails.

**Environments.** `dev` is local Supabase in Docker; `prod` is a hosted project. Address and publishable key come from git-ignored env files at build time. Secret keys never reach a client.

## 8. Languages

All texts live in one typed table from stage 2, with plural forms and no texts in screens. Ukrainian is the source. English, Polish, German, Spanish, French and Italian came before the first release. The default follows the system, with English as the fallback, and Settings can change it. Every screen is checked with the longest language.

## 9. Stages

Each stage is a few `feature/*` branches from `develop`, each with several commits and merged into `develop` by pull request. A finished stage is cut as `release/vX.Y.Z` and merged into `main`, and the release is made from `main`: `v0.1.0`, `v0.2.0`, `v0.3.0`, and `v1.0.0` after stage 4. Each stage ends with a short demo for the owner.

The server comes before the clients: see [decision 0005](../decisions/0005-server-before-clients.md).

### Stage 1. Foundation and server

1. Git repository, GitHub `dots_game`, public, first commit, branches, `.gitignore`.
2. `AGENTS.md` and `skills/`: architecture, Blood language and its traps, rules engine, design and motion, hosts, Supabase, testing, workflow, Git, code review.
3. Workspace with package boundaries, state management, dependency injection, rules and bot with tests.
4. CI: format and lint, all Blood tests, WASM build, and a check that `rules` and `bot` import nothing platform-specific.
5. Server: rules as WebAssembly in an Edge Function, accounts, rooms, matches, timer, surrender, offer to finish, quick match, invitations, Realtime.
6. Computer players that play whole matches through the real server.

Creating the hosted project and adding secrets needs the owner.

Done when: matches of two, three and four computer players with separate accounts finish on the local and on the hosted server, survive lost connections, and forged or repeated commands are refused. If the module does not load in Supabase: load it from storage or embed it as base64; last resort is approach B.

### Stage 2. The game on the screen, offline

**Risk check first:** one live sheet with animations and fonts on Windows, in Chrome and on a real Android phone. The phone is the owner's Poco X8 Pro Max. The tablet layout is checked on a real tablet if there is one, otherwise on an emulator or by making the phone report a tablet's screen size. This is about the layout of controls only: the three sheet sizes are the same on every device.

The check is done when the owner has placed dots on all three, and the measured frame rate and any missing effects are written down. If a platform fails, stop and agree on a fallback before the other screens.

| Failure | Fallback |
| --- | --- |
| `ui.web` cannot draw something | Small own JavaScript renderer for the frame data that Blood produces |
| `ui.android` unusable or too slow | The web build inside an Android WebView, packaged as an APK |

Then bot setup with the number of bots and a level for each, translation table, `docs/motion.md`, all screens and animations, bot and one-device modes, saved settings, wide, tablet and phone layouts, both themes. Missing designs (bot setup on phone, search, guest room, reconnecting) are made in the existing style and shown to the owner first. Until stage 3, «Швидка гра» starts a bot match, and «Грати з друзями» is hidden.

Done when: every item in `docs/motion.md` is accepted on all three platforms.

### Stage 3. Online in the clients

The client side of section 7: sockets on every platform, sign-in, quick match, rooms, invitations, timer, reconnecting, and their screens.

Done when: a four-player match between Windows, web and Android survives a lost connection.

### Stage 4. Polish and launch

Languages, performance, accessibility basics (contrast, text size, keyboard), smoke tests in `docs/qa/`, icons, signed APK, Windows zip, web on GitHub Pages, release automation, and a summary of decisions for the video.

Done when: a stranger can open the link, or install the build, and finish an online match in another language.

## 10. Testing

- Rules: a test for every rule, plus random full matches checking invariants (score equals captured dots, captured dots never form walls).
- Same result everywhere: a recorded set of matches must give the same answer in the native build, the browser WASM and the server WASM.
- App: message-by-message tests with fake ports, including lost, repeated and reordered network events.
- Backend: Deno tests for commands and access rules; database tests for row-level security and simultaneous commands.
- View: scripted frames on Windows; manual list for web and Android.
- Long suites are split into independent groups and run in parallel.

## 11. Left to the builder

Names inside packages, file split, exact JSON fields, SQL details, CI layout, error texts, and the order of work inside a stage.
