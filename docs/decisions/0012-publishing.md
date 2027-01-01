# 0012. Publishing from `main`

**Problem.** The hosted server and the game in the browser must change together, and never by an ordinary pull request.

**Choice.** `.github/workflows/publish.yml` runs for every merge into `main`, which is a release. It builds the Windows and Android games, then updates the database, then the functions, then the game on GitHub Pages, and makes the release, see [`0014`](0014-releases.md). If a step fails, the next ones do not start, so a new game never meets an old server.

| Name | Kind | Where |
| --- | --- | --- |
| `SUPABASE_ACCESS_TOKEN` | Secret | Environment `production`, open to `main` only |
| `ANDROID_KEY`, `ANDROID_KEY_PASSWORD` | Secrets | Environment `production` |
| `SUPABASE_PROJECT_ID` | Variable | Environment `production` |
| `API_URL`, `PUBLISHABLE_KEY`, `PAGE_URL` | Variables | Repository; every browser receives them |

**The token.** A scoped token of the Supabase account, for this project only, with the permissions `projects_read`, `database_write`, `database_pooling_config_read`, `edge_functions_read` and `edge_functions_write`. A token without a scope opens every project of the account and must not be used here.

**Without the token.** The variable `SERVER_VERSION` of `production` holds the fingerprint of the server code that was deployed by hand, from `scripts/server-version.sh`. When the token is missing and the fingerprint is still the same, the server is left alone and the rest is published. When the server code has changed, the release stops at the start.

**Order of changes.** People may still have the previous game open while the server is updated. A migration therefore only adds; what the old game uses is removed one release later.

**Price.** GitHub Pages lets a browser keep files for ten minutes, so a release reaches everybody a little later.
