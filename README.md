<div align="center">

<img src="hosts/web/shell/icon.svg" width="96" alt="">

# Dots

**The pen-and-paper classic, alive on every screen.**<br>
Surround the other dots, take them, and watch your own.

[![Play in the browser](https://img.shields.io/badge/Play_in_the_browser-1D4ED8?style=for-the-badge&logo=googlechrome&logoColor=white)](https://dmytrokutko.github.io/dots_game/)
[![Download for Android](https://img.shields.io/badge/Android-APK-0B7A3E?style=for-the-badge&logo=android&logoColor=white)](https://github.com/DmytroKutko/dots_game/releases/latest/download/dots-android.apk)
[![Download for Windows](https://img.shields.io/badge/Windows-ZIP-7C2FC9?style=for-the-badge)](https://github.com/DmytroKutko/dots_game/releases/latest/download/dots-windows.zip)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/play-dark.gif">
  <img src="docs/media/play-light.gif" width="860" alt="A short match: Anna closes a chain around three red dots and takes them, then Max takes two blue ones">
</picture>

</div>

## How to play

1. **Place a dot.** Players take turns on the crossings of a squared sheet.
2. **Build a chain.** Your dots connect to their neighbours across, down and diagonally.
3. **Close it.** Every dot of the others inside is yours and scores a point. The land is closed for everybody.
4. **Score the most.** The match ends when the sheet is full, or when everybody agrees to finish.

The edge of the sheet does not close a chain. The [full rules](docs/game-rules.md) cover the rest.

## Ways to play

| | |
| --- | --- |
| **Quick match** | Two to four players, found online. A match of four starts at once. |
| **With friends** | Open a room and send its link or its six-letter code. |
| **Against bots** | One to three of them, each easy, medium or hard. |
| **On one device** | Up to four people around one screen. |

Online every turn has 60 seconds. There is no e-mail and no password: choose a nickname and play. If the connection drops, or you close the game, come back and play on while the match lasts.

## One game, every screen

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/devices-dark.png">
  <img src="docs/media/devices-light.png" alt="The game in a desktop window, on a tablet and on a phone">
</picture>

Everybody plays with everybody: a Windows window, a browser tab and a phone can share one sheet.

| | Runs on | Get it |
| --- | --- | --- |
| **Browser** | A current browser, nothing to install | [Play](https://dmytrokutko.github.io/dots_game/) |
| **Android** | Android 9 and newer, 64-bit phones and tablets, upright or on the side | [dots-android.apk](https://github.com/DmytroKutko/dots_game/releases/latest/download/dots-android.apk), about 2 MB |
| **Windows** | Windows 10 and 11, 64-bit | [dots-windows.zip](https://github.com/DmytroKutko/dots_game/releases/latest/download/dots-windows.zip), about 1.5 MB: unpack and start `dots.exe` |

The Windows game has no paid certificate, so Windows may ask before the first start: “More info”, then “Run anyway”.

## Written in Blood

The whole game, from the rules to the last splash of ink, is written in [Blood](https://github.com/anomalyco/blood): one language and one codebase for all three platforms. Only thin shells speak to the system, with a little JavaScript in the browser, Java on Android, C on Windows and TypeScript on the server.

```mermaid
flowchart TB
    subgraph hosts ["Hosts: window, input, network"]
        windows[Windows] ~~~ web["Browser<br>(WebAssembly)"] ~~~ android[Android]
    end
    subgraph shared ["Shared by every platform"]
        bridge["bridge<br>notes between game and system"] --> view["view<br>screens, sheet, animations"]
        view --> match["match<br>a match and its players"] & online["online<br>rooms, search, connection"] & settings["settings"]
        match --> bot["bot<br>three levels"]
        bot --> rules
        online --> rules(["rules<br>dots, chains, captures"])
    end
    subgraph backend ["Supabase"]
        functions["Edge Functions"] --> judge["judge<br>(WebAssembly)"]
        functions --> db[("Postgres")]
    end
    hosts --> bridge
    judge --> rules
    hosts <-. "moves and matches" .-> backend
```

- **Clean Architecture.** Dependencies point inwards. The rules know nothing about screens, networks or clocks, and the compiler refuses a pure package that tries to reach the system.
- **State changes in one place.** An event goes into a reducer; new state and plain descriptions of the work to do come out. That makes a whole match easy to test.
- **One set of rules.** The server runs the very same rules, compiled to WebAssembly, and checks every move. A tampered game cannot make a move the rules forbid.
- **Drawn, not assembled.** Chains, hatching, splashes and transitions are drawn by the game itself on the graphics card.

Curious why something is the way it is? Every important choice and workaround has a short record in [docs/decisions](docs/decisions/).

## Build it yourself

With Blood installed, in Git Bash on Windows:

```sh
./scripts/build-windows.sh && ./build/windows/dots.exe
```

Online play then needs a server; a local one runs in Docker. [Build and run from source](docs/development.md) covers this, the browser and Android.

## Read more

[Rules](docs/game-rules.md) · [Design of the project](docs/specs/2027-01-01-dots-game-design.md) · [Look of the game](design/DESIGN.md) · [Decisions](docs/decisions/) · [Releases](https://github.com/DmytroKutko/dots_game/releases) · [Instructions for AI agents](AGENTS.md)
