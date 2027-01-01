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

## Branches from `feature/11`

All screens of the offline game: menu, bot setup, one device, match, results, rules, settings; texts table; all layouts; both themes. Then release `v0.2.0`.
