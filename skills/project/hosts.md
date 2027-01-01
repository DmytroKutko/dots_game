# Skill: Hosts

A host opens a window, passes input, runs the loop, carries notes between the game and the device, and nothing else.

| Host | Means |
| --- | --- |
| `windows` | `ui.Window`, settings in `%APPDATA%`, network through WinHTTP (`native/net.c`) |
| `web` | `ui.web` compiled to WebAssembly without imports; our own JavaScript shell with `fetch`, `localStorage` and real inputs for the text fields, see [`0006`](../../docs/decisions/0006-web-host.md) |
| `android` | `ui.android` as a shared library for `android-arm64`, `BloodView` in an Activity, API 28 and newer, Vulkan; `HttpURLConnection` and `SharedPreferences` in `Device.java` |
| `server` | WebAssembly export of `dots.judge` for the Supabase function |
| `recorder` | A development tool that records matches for comparing builds of the judge |
| `player` | A development tool: the bot as WebAssembly for the computer players of `scripts/play-online.sh` |

* Android libraries are arm64 only. Use a real phone; an x86 emulator may not load them.
* Build with `scripts/build-windows.sh`, `scripts/build-web.sh` and `scripts/build-android.sh`; results go to `/build/`.
* The layout depends only on the size of the window, never on the platform or the model. Check 360×640, 640×360, 394×853, 834×1194 and 1194×834.
* A host tells the screen three things about input: `touching` (the last press was a finger), `held` (it is down now) and `insets` (system bars and cutouts).
* After changing `assets/icon/icon.svg` run `python scripts/build-icons.py` and repeat the change in `hosts/android/app/res/drawable/`.
* `dots.exe --scene two --headless-render FILE --frames 120` draws a prepared match into a picture (`menu`, `bots`, `local`, `leave`, `result`, `rules`, `settings`, `language`, `nickname`, `search`, `friends`, `room`, `start`, `two`, `three`, `four`, `online`, `full`; add `--dark`, `--calm`, `--size 360x640`, `--touch` or `--offer`).
* Fonts travel with the application. Check Ukrainian letters on every host.
* Save the match when the application goes to the background.
* Write measured frame rates into the decision record of the host.
* `DOTS_ENV=dev` (the default) builds a game for the local Supabase, `DOTS_ENV=prod` for the hosted one from `.env.prod`. Each environment keeps its own account on a device.
* Several players on one computer: `dots.exe --profile NAME`, and `?player=NAME` in a browser.
* A phone reaches the local Supabase through USB: `adb reverse tcp:55321 tcp:55321`.
* On Windows the clock of the window moves only with its events, so `main.blood` ticks it in quiet frames. Otherwise the springs stand still while somebody else moves.
