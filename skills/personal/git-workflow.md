# Skill: Git workflow

| Branch | Purpose |
| --- | --- |
| `main` | Released versions only |
| `develop` | Where finished work meets |
| `feature/NN-name` | One part of a stage, from `develop`, several commits |
| `bug/name` | A fix, from `develop` |
| `release/vX.Y.Z` | Release candidate, cut from `develop` when a stage is done |

Never commit to `main` or `develop` directly.

## Pull requests

* Into `develop`: every `feature/*` and `bug/*`. Merge commits, so the steps stay visible. Keep the branches.
* Into `main`: only `release/*`. Fixes found in the candidate go to `develop` first.
* Assign the owner. The owner merges.
* Before it: go through [`docs/qa/release.md`](../../docs/qa/release.md) and write `docs/releases/vX.Y.Z.md`.
* A merge into `main` publishes the server and the web game, tags `vX.Y.Z` and makes the GitHub release with the builds, see [`0012`](../../docs/decisions/0012-publishing.md) and [`0014`](../../docs/decisions/0014-releases.md). Then raise `VERSION` in `develop`.

## Commits

Imperative mood with a type: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `design:`, `ci:`.

## Versions

`VERSION` holds `X.Y.Z+N`. `X.Y.Z` is repeated in `hosts/windows/package.blood`, which Windows shows in the properties of the game; `verify.sh` compares them. `X.Y.Z` is the next release; `N` grows by one in every pull request into `develop`, except one that changes only documents. Such a change may go into `main` without a release: `publish.yml` does not run for it. Stages release `0.1.0`, `0.2.0`, `0.3.0` and `1.0.0`.
