# Checks by hand before a release

On the release candidate, built with `DOTS_ENV=prod`. Write the date, the version and the devices beside the list in the pull request into `main`.

## Every platform: Windows, browser, Android phone, Android tablet

- [ ] The first start shows the menu in the language of the system, without an account.
- [ ] A bot match on every sheet size, to the end, and a rematch.
- [ ] Four players on one device; one surrenders, the others play on.
- [ ] Settings: both themes, calm effects, another language; all kept after a restart.
- [ ] The nickname is asked for once, a taken one is refused, and it is kept after a restart.

## Together

- [ ] Quick match between two platforms.
- [ ] A room with players from Windows, the browser and Android: by code, by link, by nickname.
- [ ] Copying the invitation on each platform, and opening the link.
- [ ] The network goes away during a turn and comes back: the match goes on, the clocks agree.
- [ ] The game is closed during a match and opened again: the match is still there.
- [ ] Somebody lets the 60 seconds run out: that player loses, the others play on.

## Screens

- [ ] Phone upright and on its side: everything in sight, the main button at the bottom.
- [ ] Phone with a keyboard open: the line being written is in sight.
- [ ] Tablet both ways. Browser from a narrow to a wide window.

## Installing

- [ ] The zip from the release starts on a computer that never had the game.
- [ ] The APK from the release installs, and the next one updates it and keeps the nickname.
