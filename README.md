# Dots Game

«Крапки»: a turn-based strategy game on squared paper for 2–4 players, written in the [Blood](https://github.com/anomalyco/blood) language for Windows, web and Android.

> In early development: stage 2 of 4. Two people can play on one device: a Windows computer, a browser, or an Android phone or tablet.

![A match of four players](design/screens/light/web/game_4_players.png)

## Play

Install Blood at the version pinned in [`workspace.blood`](workspace.blood). On Windows run these in Git Bash.

```sh
./scripts/build-windows.sh && ./build/windows/dots.exe
```

```sh
./scripts/build-web.sh && python -m http.server 8791 --bind 127.0.0.1 --directory build/web
```

The second one serves the game at <http://127.0.0.1:8791>.

For Android 9 and newer on 64-bit ARM, with the Android SDK, its NDK and Java 17. Set `ANDROID_HOME` first and connect a phone with USB debugging:

```sh
./scripts/build-android.sh && adb install -r build/android/dots.apk
```

## Work on it

Before a push:

```sh
./scripts/verify.sh
```

## Read more

* [Design of the project](docs/specs/2027-01-01-dots-game-design.md) and the [plan of the current stage](docs/plans/stage-2-client.md)
* [Rules of the game](docs/game-rules.md)
* [Why things are done this way](docs/decisions/)
* [Look of the game](design/DESIGN.md)
* [Instructions for AI agents](AGENTS.md)
