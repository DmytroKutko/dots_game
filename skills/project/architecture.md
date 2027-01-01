# Skill: Architecture

Read before adding a package, a feature or a port.

## Packages

Dependencies point inwards: `hosts → bridge → view → match, settings, online → rules, bot → store, l10n`.

* Everything in `packages/` is pure. The manifest says `caps: []`. Add a new package to the list in `scripts/check-boundaries.sh`.
* `online` is the client of the server as a state machine: it says which request to send and takes the answer, but never opens a connection.
* `bridge` turns what the game wants from a device (a request, settings to keep) into notes of plain text and back. It owns the shape of the saved settings.
* `l10n` has every text of the game. A screen never contains one: it asks `a.tr(.Word)`. See [`0013`](../../docs/decisions/0013-languages.md).
* `hosts` carry the notes: they send requests with the network client of the system and keep the settings. See [`0009`](../../docs/decisions/0009-notes-and-system-network.md).
* A package's name, folder and namespace match: `packages/settings`, `dots.settings`.

## Clean Architecture here

| Layer | In this project |
| --- | --- |
| Entities | `rules`, `bot`, and the plain types of each feature (`Settings`) |
| Use cases | `reduce` of each feature |
| Ports | The `Effect`s of a feature (`Save`, `Ask`), carried out of the game as notes |
| Interface adapters | `view` for the screen; `bridge` and the wire types of `online` for data, with their own DTOs |
| Frameworks and wiring | `hosts` |

Differences from a usual Flutter project: a use case is a function, not a class; `store` takes the place of BLoC; effects take the place of abstract repositories: a host decides how to carry them out.

## A feature

`packages/settings` is the example to follow.

| Part | Rule |
| --- | --- |
| Entities | Plain structs and enums. Impossible states cannot be written down. |
| `State`, `Event`, `Effect` | Events say what happened (`ThemePicked`), effects say what is needed (`Save`). |
| `reduce` | The only place where state changes. No `needs`. An event that changes nothing returns no effects. |
| Answer | The result of an effect comes back as an event (`Loaded`, `Answered`). |

## Dependency injection

* The game receives its surroundings from outside: a host creates `dots.view.App`, gives it the saved settings and carries its notes. Nothing inside asks for a device.
* Which server is used comes from `server.json` beside the game, written at build time.
* Data from outside has its own shapes (`SettingsDto`, the types in `online/wire.blood`) with functions that turn them into entities. Damaged data becomes a default or a named trouble, never a crash.

## Time and chance

Pure packages receive the current time and a random seed as values.
