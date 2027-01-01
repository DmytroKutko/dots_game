# Stage 2: The game on the screen. Outline

Starts after stage 1 is released. First the live sheet on every platform, because that is where the young UI library can fail; only then the other screens. The screens get detailed steps at the start of the stage.

**Spec:** [`docs/specs/2027-01-01-dots-game-design.md`](../specs/2027-01-01-dots-game-design.md)

## Review focus

1. Two clicks in one frame: only the first may place a dot.
2. Window resized or phone rotated during an animation: the sheet stays usable and nothing is lost.
3. App sent to background on Android and brought back: the match is still there.
4. Browser without WebGPU: the sheet still draws through Canvas 2D.

## Branch `feature/08-sheet`

Packages `dots.match` (pure) and `dots.view`, host `hosts/windows`.

- [ ] `dots.match`: `enum Seat { Human, Bot(dots.bot.Level) }`, two to four seats with at least one human; `State { game, seats, thinking }`, events `Started`, `Placed(u64)`, `BotMoved(u64)`, `Ticked(u64)`, effect `Think(seat)`, `reduce`. Tests: a click during the bot's turn changes nothing; two clicks in one frame place one dot; three bots of different levels move in turn after the human, each with its own level.
- [ ] `docs/motion.md`: every animation with duration, easing and its calm version.
- [ ] `dots.view.sheet`: paper, grid, dots, hatching, outlines, last move, target; then drop, ink ring, contour drawing, hatching sweep, hollow pop, "+N". Animation state lives in the view and is fed by `Outcome`.
- [ ] `hosts/windows`: window, loop, `provide` with `SettingsRepository.File`, and `--render FILE --scene NAME --frame N`.
- [ ] Approved frames in `packages/view/frames/`; `scripts/check-frames.sh` compares them.

## Branch `feature/09-web`

- [ ] `hosts/web`: Blood entry with `ui.web.Surface`, a JavaScript shell with canvas, resize, fonts, pointer and touch.
- [ ] Measure in Chrome and with WebGPU switched off. Write the result into `docs/decisions/0006-web-host.md`.

## Branch `feature/10-android`

- [ ] `hosts/android`: `cdylib` for `android-arm64`, Activity with `BloodView`, fonts as assets, Gradle build, saved match on `blood_android_snapshot`.
- [ ] Two-step placing by touch, pinch and drag.
- [ ] Measure on the owner's Poco X8 Pro Max over USB. Write the result into `docs/decisions/0007-android-host.md`.

**Stop here:** the owner has placed dots on all three platforms, and frame rates and missing effects are written down. If a platform fails, agree on a fallback before building the screens.

## Branches from `feature/11`

All screens of the offline game: menu, bot setup, one device, match, results, rules, settings; texts table; wide, tablet and phone layouts; both themes. Then release `v0.2.0`.
