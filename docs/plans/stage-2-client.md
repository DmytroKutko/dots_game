# Stage 2: The game on the screen. Outline

Starts before stage 1 is released, by the owner's decision: the server works, and the first thing to see is the sheet. First the live sheet on every platform, because that is where the young UI library can fail; only then the other screens. The screens get detailed steps at the start of the stage.

**Spec:** [`docs/specs/2027-01-01-dots-game-design.md`](../specs/2027-01-01-dots-game-design.md)

## Review focus

1. Two clicks in one frame: only the first may place a dot.
2. Window resized or phone rotated during an animation: the sheet stays usable and nothing is lost.
3. App sent to background on Android and brought back: the match is still there.
4. Browser without WebGPU: the sheet still draws through Canvas 2D.

## Branch `feature/09-sheet`

Two people play on one device, on Windows and in a browser. No menu yet.

- [x] `dots.match` (pure): `State { game, names, pens }`, events `Started`, `Repeated`, `Placed(u64)`, `Finished`, and `reduce`. Nothing here needs an effect yet.
- [x] `docs/motion.md`: every animation with duration, easing and its calm version.
- [x] `dots.view`: the sheet, its animations, ink, controls and the match screen. Animation state lives in the view.
- [x] `hosts/windows`: window, loop, fonts, theme of the system, and `--scene NAME` with `--headless-render FILE --frames N` for pictures.
- [x] `hosts/web`: Blood exports and a JavaScript shell with canvases, resize, fonts, pointer and keys. Checked with WebGPU and without it, see [`0006-web-host.md`](../decisions/0006-web-host.md).

Moved to the branches of the other screens: bots in `dots.match` with the effect `Think`, saved settings, approved frames with `scripts/check-frames.sh`.

## Branch `feature/10-android`

- [x] `hosts/android`: `cdylib` for `android-arm64`, Activity with `BloodView`, fonts as assets, a build without Gradle, saved match on `blood_android_snapshot`.
- [x] Two-step placing by touch, pinch and drag, on Android and in a browser.
- [x] `packages/view/layout.blood`: layouts for a phone and a tablet, upright and on their side, chosen by the size of the window.
- [x] One icon for the three platforms, made by `scripts/build-icons.py`.
- [x] Measure on the owner's Poco X8 Pro Max over USB. Write the result into `docs/decisions/0007-android-host.md`.

**Stop here:** the owner has placed dots on all three platforms, and frame rates and missing effects are written down. If a platform fails, agree on a fallback before building the screens.

## Branch `feature/11-menu-bots`

The whole game: offline and online, on the three platforms.

- [x] Bots in `dots.match`: up to three, each with its own level.
- [x] Menu, bot setup, one device, leaving a match, result, rules, settings. Both themes, all layouts.
- [x] `dots.online`: an anonymous account with a nickname that only its owner can use, quick match, room by code or invitation, the match itself.
- [x] Network, saved settings and text input on Windows, in a browser and on Android, see [`0008`](../decisions/0008-online-client.md), [`0009`](../decisions/0009-notes-and-system-network.md) and [`0010`](../decisions/0010-text-input.md).
- [x] `dev` and `prod`, see [`0011`](../decisions/0011-environments.md).
- [x] Played by three, a Windows window, a browser and the Poco X8 Pro Max: a whole match by code and invitation on `dev`, and a quick match with its first round on `prod`.

## Branches to the release

- [x] `feature/12-publish`: the server and the web game are published from `main`.
- [x] `feature/13-connection`: a lost connection, four players, copying the code, a link to a room.
- [x] `feature/14-languages`: English, Polish, German, Spanish, French and Italian.
- [x] `feature/15-release`: a signed APK, a Windows archive, a list of checks by hand.
- [x] `feature/16-readme`: the front page of the repository, with a recorded match.
