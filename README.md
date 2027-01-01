<div align="center">

<img src="hosts/web/shell/icon.svg" width="96" alt="">

# Dots

**The pen-and-paper classic, alive on every screen.**<br>
Surround the other dots, take them, and watch your own.

<a href="https://github.com/anomalyco/blood"><img src="docs/media/written-in-blood.png" height="56" alt="Written in Blood: 94% of the game's code"></a>

One game for Windows, Android and the browser, from the rules to the last animation in the [Blood](https://github.com/anomalyco/blood) language.<br>
TypeScript appears only on the server, to connect the game to Supabase.

<a href="https://dmytrokutko.github.io/dots_game/"><img src="docs/media/button-play.png" height="44" alt="Play in the browser"></a>
<a href="https://github.com/DmytroKutko/dots_game/releases/latest/download/dots-android.apk"><img src="docs/media/button-android.png" height="44" alt="Download the APK for Android"></a>
<a href="https://github.com/DmytroKutko/dots_game/releases/latest/download/dots-windows.zip"><img src="docs/media/button-windows.png" height="44" alt="Download the ZIP for Windows"></a>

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

| Mode | Who you meet |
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

This project is an experiment in how far one young language can go: [Blood](https://github.com/anomalyco/blood) draws the interface, plays the bots, keeps the state, speaks to the server and judges every move, on three platforms from one codebase.

| Language | Lines | What it does |
| --- | ---: | --- |
| **Blood** | **11,100** | **The game: rules, bots, screens, animations, online play, and the judge on the server** |
| TypeScript | 1,900 | Supabase functions around that judge, and tools that test them |
| SQL | 700 | Tables and rights of the database |
| JavaScript, Java, C | 700 | Thin shells where a browser, Android or Windows wants its own language |

```mermaid
flowchart LR
    hosts["<b>Hosts</b><br>Windows<br>Browser<br>Android"]
    bridge["<b>bridge</b><br>notes between<br>game and system"]
    view["<b>view</b><br>screens, sheet,<br>animations"]
    features["<b>Features</b><br>match<br>online<br>settings"]
    domain["<b>Domain</b><br>rules<br>bot"]
    server["<b>Supabase</b><br>Edge Functions<br>Postgres"]
    judge["<b>judge</b><br>checks moves,<br>in WebAssembly"]

    hosts --> bridge --> view --> features --> domain
    hosts <-. "moves" .-> server
    server --> judge --> domain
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
