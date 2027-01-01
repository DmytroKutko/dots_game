# Skill: Architecture

Read before adding a package, a feature or a port.

## Packages

Dependencies point inwards: `hosts → view, storage, online → match, settings, lobby → rules, bot → store`.

* Pure: `store`, `rules`, `bot`, `settings`, `match`, `lobby`, `l10n`. The manifest says `caps: []`. Add a new pure package to the list in `scripts/check-boundaries.sh`.
* Data: `storage`, `online`. They ask only for the capabilities they use, such as `caps: [.Fs]`.
* `view` depends on features, never on data packages.
* A package's name, folder and namespace match: `packages/settings`, `dots.settings`.

## Clean Architecture here

| Layer | In this project |
| --- | --- |
| Entities | `rules`, `bot`, and the plain types of each feature (`Settings`) |
| Use cases | `reduce` and `perform` of each feature |
| Ports | `service`s declared by the feature that needs them (`SettingsRepository`) |
| Interface adapters | `view` for the screen; `storage` and `online` for data, with their own DTOs |
| Frameworks and wiring | `hosts` |

Differences from a usual Flutter project: a use case is a function, not a class; `store` takes the place of BLoC; `service` and `layer` take the place of abstract classes with a container.

## A feature

`packages/settings` is the example to follow.

| Part | Rule |
| --- | --- |
| Entities | Plain structs and enums. Impossible states cannot be written down. |
| Port | A `service` in the feature, with its own typed error. |
| `State`, `Event`, `Effect` | Events say what happened (`ThemePicked`), effects say what is needed (`Save`). |
| `reduce` | The only place where state changes. No `needs`. An event that changes nothing returns no effects. |
| `perform` | The use case. Calls the port and returns the result as an event. |

## Dependency injection

* Implementations are `layer`s in data packages, named after their means: `SettingsRepository.File`.
* Only a host's `main` and tests write `provide`.
* A layer translates system errors into the port's error. `std.sys.IoError` never leaves a data package.
* Files and network have their own shapes (`SettingsDto`) with `to_dto` and `to_domain`.

## Time and chance

Pure packages receive the current time and a random seed as values.
