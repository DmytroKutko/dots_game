#!/usr/bin/env bash
# Checks a running local Supabase (`npx supabase@3.8.0 start`): the database, accounts, rooms, matches and the lobby.
# Run scripts/check-server.sh first: it builds the module and records the matches.
set -euo pipefail
cd "$(dirname "$0")/.."

supabase() { npx --yes supabase@3.8.0 "$@" < /dev/null; }

supabase migration up
# Keys of the local stack only. They are the same on every computer.
eval "$(supabase status -o env | grep -E '^(API_URL|PUBLISHABLE_KEY|SECRET_KEY)=')"
export API_URL PUBLISHABLE_KEY SECRET_KEY

supabase test db & db=$!
./scripts/play-online.sh & online=$!
cd scripts/local
deno run --allow-env --allow-net=127.0.0.1,localhost accounts.ts & accounts=$!
# About a minute: one of its matches waits until a player really runs out of time.
deno run --allow-env --allow-net=127.0.0.1,localhost --allow-read=../../build matches.ts & matches=$!
failed=0
for job in $db $accounts $matches $online; do wait "$job" || failed=1; done
exit $failed
