#!/usr/bin/env bash
# Checks a running local Supabase (`npx supabase@3.8.0 start`): the database, the judge and accounts.
# Run scripts/check-server.sh first: it builds the module and records the matches.
set -euo pipefail
cd "$(dirname "$0")/.."

supabase() { npx --yes supabase@3.8.0 "$@" < /dev/null; }

supabase migration up
# Keys of the local stack only. They are the same on every computer.
eval "$(supabase status -o env | grep -E '^(API_URL|PUBLISHABLE_KEY|SECRET_KEY)=')"
export API_URL PUBLISHABLE_KEY SECRET_KEY

supabase test db & db=$!
deno run --allow-env --allow-net=127.0.0.1,localhost --allow-read=build scripts/local/judge.ts & judge=$!
deno run --allow-env --allow-net=127.0.0.1,localhost scripts/local/accounts.ts & accounts=$!
failed=0
for job in $db $judge $accounts; do wait "$job" || failed=1; done
exit $failed
