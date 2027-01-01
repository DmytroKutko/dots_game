# Stage 1: Foundation. Implementation Plan

**Goal:** a repository with working architecture, rules and bot, and one live animated sheet on Windows, in a browser and on an Android phone.

**Architecture:** layers are packages and the compiler guards their boundaries. Every feature has state, events, a pure reducer, effects and ports; hosts wire layers with `provide`.

**Tech stack:** Blood 0.0.30 (`ui`, `motion`, `ui.web`, `ui.android`), TypeScript on Deno for the server shell, GitHub Actions.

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

1. Two clicks in one frame: only the first may place a dot.
2. A move list damaged or out of order on the server: refused with a reason, never a crash.
3. Window resized or phone rotated during an animation: the sheet stays usable and nothing is lost.
4. App sent to background on Android and brought back: the match is still there.
5. Browser without WebGPU: the sheet still draws through Canvas 2D.

---

## Branch `feature/01-foundation`

- [x] `store`: `Store.new(state)`, `Store.send(event, reduce)`, `Store.take() -> Vec<Effect>`; effects come out once and in order.
- [x] `settings`: `Settings`, port `SettingsRepository { load, save }`, `State`, `Event`, `Effect`, `reduce`, `perform`, `tidy(name)`.
- [x] `storage`: `SettingsRepository.File(dir)` with its own file shape; damaged file reported, unknown words become defaults.
- [x] `scripts/check-boundaries.sh`, `scripts/verify.sh`, CI on Linux.
- [x] `AGENTS.md`, `skills/`, decision records 0001–0004.

## Branch `feature/02-rules`

Package `dots.rules`. Produces:

```blood
pub struct Field { pub w: u64, pub h: u64 }                  // Field.small(), Field.medium(), Field.large()
pub struct Point { pub x: u64, pub y: u64 }
pub enum Command { Place(Point), Surrender }
pub enum Refusal { NotYourTurn, Outside, Taken, Closed, Over }
pub struct Territory { pub seat: u64, pub outline: Vec<Point>, pub inside: Vec<Point>, pub captured: Vec<Point> }
pub struct Outcome { pub territories: Vec<Territory>, pub over: bool }
pub enum Ending { FieldFull, Agreed, LastStanding }
pub fn Match.new(field: Field, players: u64) -> Match
pub fn Match.apply(mut m: Match, seat: u64, command: Command) -> Outcome fails { Refusal }
pub fn Match.agree(mut m: Match)                              // everybody accepted the offer to finish
pub fn Match.turn(m: Match) -> u64
pub fn Match.scores(m: Match) -> [u64; 4]
pub fn Match.winners(m: Match) -> Vec<u64>                    // several on a draw, empty while playing
```

Each item is test first, then code, then a commit.

- [ ] Placing and turn order. Tests: a dot on an edge and a corner is accepted; a taken point gives `Taken`; another seat gives `NotYourTurn`; three players go 0, 1, 2, 0.
- [ ] Enclosed area. The unit square is split by both diagonals into four triangles; a segment between two neighbouring live dots is a wall; triangles not reached from outside are enclosed. Tests: a four-dot diamond encloses its centre; an open contour encloses nothing; a contour closed through the field's edge encloses nothing.
- [ ] Capture. Tests: one enemy dot in a diamond gives one point; two enemies give two; an empty loop gives no territory; points inside a territory give `Closed`.
- [ ] Largest outline. Tests: two adjoining loops, one with an enemy dot, become one territory with no inner line; the empty part adds no points.
- [ ] Protected borders and dead dots. Tests: a dot on a fixed outline cannot be captured; a captured dot forms no wall; a territory inside a new one keeps its owner.
- [ ] Empty loops. Tests: an enemy dot placed in an empty loop is captured at once; the same dot survives when its move completes its own capture.
- [ ] End of match. Tests: full field; `agree`; surrender with two and with three players; equal top scores give two winners; a surrendered player with the best score does not win.
- [ ] Random matches with `verify`: score equals captured dots of others; a captured dot is never on a new outline; every match ends within `w * h` moves.

## Branch `feature/03-bot`

Package `dots.bot`, depends on `dots.rules`. Produces:

```blood
pub enum Level { Easy, Medium, Hard }
pub fn Bot.new(seed: u64) -> Bot
pub fn Bot.start(mut b: Bot, m: dots.rules.Match, level: Level)
pub fn Bot.step(mut b: Bot, m: dots.rules.Match, work: u64) -> Option<dots.rules.Point>   // `.None`: still thinking
pub fn agrees(m: dots.rules.Match, seat: u64) -> bool
```

`work` counts positions, not time, so the package needs no clock and a game is repeatable.

- [ ] Tests: always a legal move; same seed, same match; takes a capture that is one move away; `Medium` closes its own loop when the enemy threatens it (`Hard` too).
- [ ] Several bots: one `Bot` per seat, each started with its own level. Test: an easy, a medium and a hard bot together with a fourth player finish a match with only legal moves.
- [ ] Strength: over 40 seeded matches on 16×12 `Hard` beats `Easy` in at least 30. Split by seed ranges and run in parallel.

## Branch `feature/04-sheet`

Packages `dots.match` (pure) and `dots.view`, host `hosts/windows`.

- [ ] `dots.match`: `enum Seat { Human, Bot(dots.bot.Level) }`, two to four seats with at least one human; `State { game, seats, thinking }`, events `Started`, `Placed(Point)`, `BotMoved(Point)`, `Ticked(u64)`, effect `Think(seat)`, `reduce`. Tests: a click during the bot's turn changes nothing; two clicks in one frame place one dot; three bots of different levels move in turn after the human, each with its own level.
- [ ] `docs/motion.md`: every animation with duration, easing and its calm version.
- [ ] `dots.view.sheet`: paper, grid, dots, hatching, outlines, last move, target; then drop, ink ring, contour drawing, hatching sweep, hollow pop, "+N". Animation state lives in the view and is fed by `Outcome`.
- [ ] `hosts/windows`: window, loop, `provide` with `SettingsRepository.File`, and `--render FILE --scene NAME --frame N`.
- [ ] Approved frames in `packages/view/frames/`; `scripts/check-frames.sh` compares them.

## Branch `feature/05-web`

- [ ] `hosts/web`: Blood entry with `ui.web.Surface`, a JavaScript shell with canvas, resize, fonts, pointer and touch.
- [ ] Measure in Chrome and with WebGPU switched off. Write the result into `docs/decisions/0005-web-host.md`.

## Branch `feature/06-android`

- [ ] `hosts/android`: `cdylib` for `android-arm64`, Activity with `BloodView`, fonts as assets, Gradle build, saved match on `blood_android_snapshot`.
- [ ] Two-step placing by touch, pinch and drag.
- [ ] Measure on the owner's Poco X8 Pro Max over USB. Write the result into `docs/decisions/0006-android-host.md`.

## Branch `feature/07-server-rules`

- [ ] `hosts/server`: export `judge(ptr, len) -> ptr` for WebAssembly. Input: field, players, accepted commands, new command, as JSON. Output: accepted or refusal, next seat, scores, ending.
- [ ] `supabase/functions/match`: a thin function that loads the module and answers on the local Supabase.
- [ ] One recorded set of matches gives the same answers in the native build and in WebAssembly. Damaged and reordered lists are refused.
- [ ] Replay of a full 32×24 match takes less than 100 ms.

## Release `v0.1.0`

- [ ] The owner has placed dots on all three platforms; frame rates and missing effects are written down.
- [ ] `release/v0.1.0` from `develop`, pull request into `main`, tag and GitHub release with the Windows build and APK.
