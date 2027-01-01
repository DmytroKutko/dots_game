# Skill: Rules engine and bot

[`docs/game-rules.md`](../../docs/game-rules.md) is the source of truth. Never decide an open question in code.

* `dots.rules` is the only place with rules. The client, the bot and the server all call it.
* It is deterministic: the same commands always give the same match.
* A refused command changes nothing and says why.
* `Outcome` carries everything the sheet needs to animate, so the view never works out captures itself.
* Every rule has a test named after it. A found mistake gets a test first.
* A match has one to three bots, each with its own level. Never store one level for the whole match.
* A bot counts its work in positions, not in time, and works in small steps, so it never blocks the interface.
* After changing how a bot thinks, measure the levels again on at least 100 matches with seeds that were not used for tuning. Thirty or forty matches mislead.
