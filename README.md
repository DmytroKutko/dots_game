# Dots Game

«Крапки»: a turn-based strategy game on squared paper for 2–4 players, written in the [Blood](https://github.com/anomalyco/blood) language for Windows, web and Android.

Play against bots, on one device, or online with friends or strangers, on Windows, in a browser and on Android, in seven languages. Released games: [Releases](https://github.com/DmytroKutko/dots_game/releases).

![A match of four players](design/screens/light/web/game_4_players.png)

## Build it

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

## Play online

A build talks to one server. Without any setting it is the local one, which needs Docker:

```sh
npx supabase@3.8.0 start
```

For a hosted Supabase project copy `.env.prod.example` to `.env.prod`, fill in the address and the publishable key, and build with `DOTS_ENV=prod`:

```sh
DOTS_ENV=prod ./scripts/build-windows.sh
```

The server must be running when the game is built: its address goes into the build. A phone reaches the local server through USB after `adb reverse tcp:55321 tcp:55321`.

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
