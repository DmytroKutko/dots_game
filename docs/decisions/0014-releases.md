# 0014. Releases of the Windows and Android games

**Problem.** Players need files they can install, and every new version must update the one before.

**Choice.** A merge into `main` runs `publish.yml`: it looks for the secrets and the version, builds both games, updates the server, publishes the browser game, and only then makes the GitHub release `vX.Y.Z` with a zip for Windows, an APK and their check sums. The text comes from `docs/releases/vX.Y.Z.md`. A version that is released already stops everything at the start.

**The key of the Android game.** Android takes an update only when it is signed with the same key. `scripts/new-android-key.sh` makes the key once, outside the repository, and can put it into the secrets `ANDROID_KEY` and `ANDROID_KEY_PASSWORD` of the environment `production`. Secrets cannot be read back, so the owner keeps a copy. Without it nobody could update the game: they would have to remove it and lose the account on that phone.

**No key for Windows.** A certificate costs money every year. Without one Windows asks before the first start; the text of the release says what to press.

**Processors.** Blood builds for AVX2 by default, which cheap processors lacked until 2020. `build-windows.sh` asks for `x86-64-v2` instead.

**Price.** The APK is for 64-bit ARM only, and nothing updates by itself: players download the next version.
