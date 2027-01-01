# Skill: Hosts

A host opens a window, passes input, runs the loop, provides layers, and nothing else.

| Host | Means |
| --- | --- |
| `windows` | `ui.Window`, files in `%APPDATA%`, Blood network with AWS-LC |
| `web` | `ui.web` compiled to WebAssembly without imports; our own JavaScript shell, see [`0006`](../../docs/decisions/0006-web-host.md) |
| `android` | `ui.android` as a shared library for `android-arm64`, `BloodView` in an Activity, API 28 and newer, Vulkan |
| `server` | WebAssembly export of `dots.judge` for the Supabase function |
| `recorder` | A development tool that records matches for comparing builds of the judge |
| `player` | A development tool: the bot as WebAssembly for the computer players of `scripts/play-online.sh` |

* Android libraries are arm64 only. Use a real phone; an x86 emulator may not load them.
* Build with `scripts/build-windows.sh` and `scripts/build-web.sh`; results go to `/build/`.
* `dots.exe --scene two --headless-render FILE --frames 120` draws a prepared match into a picture (`start`, `two`, `four`, `full`; add `--dark` or `--calm`).
* Fonts travel with the application. Check Ukrainian letters on every host.
* Save the match when the application goes to the background.
* Write measured frame rates into the decision record of the host.
