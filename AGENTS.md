# Dots Game — Agent Instructions

This file is the single source of truth for all AI coding agents working on the **Dots Game** («Крапки») repository.

## 1. Project Overview

* **Name:** Dots Game (UI title: «Крапки»)
* **Type:** Turn-based strategy game on squared paper for 2–4 players. Players place dots on grid intersections and capture opponents' dots by surrounding them.
* **Targets:** Windows desktop, web, Android phone and tablet
* **Modes:** quick match online, room with friends, versus bot, several players on one device
* **Language:** Blood, pinned in `workspace.blood`. The server shell is TypeScript on Supabase.
* **UI languages:** Ukrainian is the source; English, Polish, German, Spanish, French and Italian come in stage 4
* **Application ID:** `io.github.dkutko.dotsgame`
* **Status:** stage 1 of 4, see [`docs/plans/stage-1-foundation.md`](docs/plans/stage-1-foundation.md)

## 2. Where Things Are

| What | Where |
| --- | --- |
| Approved design of the whole project | [`docs/specs/2027-01-01-dots-game-design.md`](docs/specs/2027-01-01-dots-game-design.md) |
| Game rules and open questions | [`docs/game-rules.md`](docs/game-rules.md) |
| Why things are done this way | `docs/decisions/` |
| Colors, type, layout and board drawing | [`design/DESIGN.md`](design/DESIGN.md) |
| Final screens: images and standalone HTML | `design/screens/`, `design/html/` |

## 3. Core Rules

1. **Stay in scope.** Implement only the requested task.
2. **Do not guess rules.** If a case is not covered in `docs/game-rules.md`, or is an open question there, ask the owner and record the answer in that file.
3. **Keep the boundaries.** Dependencies point inwards. Pure packages have `caps: []` and never ask for host services. Hosts hold no logic.
4. **State changes only in reducers.** The outside world is reached only through ports.
5. **Write down workarounds.** Every workaround and every important choice gets a record in `docs/decisions/`.
6. **Support both themes from the start.** Take colors from theme tokens. The board is white in both themes; player colors do not change.
7. **Design files are the reference, not production code.** Do not ship the HTML from `design/html/`.
8. **Protect secrets.** Never commit `.env*` files (except `*.example` templates), keys or tokens.
9. **Git:** never commit to `main` or `develop` directly.

## 4. Skills

Read the matching file before starting work in that area.

| Area | Skill |
| --- | --- |
| Packages, state management, dependency injection, errors | [`skills/project/architecture.md`](skills/project/architecture.md) |
| Blood: commands, style, traps, upgrades | [`skills/project/blood-language.md`](skills/project/blood-language.md) |
| Rules engine and bot | [`skills/project/rules-engine.md`](skills/project/rules-engine.md) |
| Screens, board and animations | [`skills/project/design-and-motion.md`](skills/project/design-and-motion.md) |
| Windows, web, Android and server hosts | [`skills/project/hosts.md`](skills/project/hosts.md) |
| Supabase backend | [`skills/project/supabase-backend.md`](skills/project/supabase-backend.md) |
| Tests | [`skills/project/testing.md`](skills/project/testing.md) |
| How a task goes from plan to pull request | [`skills/personal/dev-pipeline.md`](skills/personal/dev-pipeline.md) |
| Branches, commits, versions, releases | [`skills/personal/git-workflow.md`](skills/personal/git-workflow.md) |
| Self-review | [`skills/personal/code-review.md`](skills/personal/code-review.md) |
