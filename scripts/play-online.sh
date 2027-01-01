#!/usr/bin/env bash
# Nine computer players with their own accounts play matches of two, three and four on a real server.
# By default that is the running local Supabase. For a hosted project set API_URL and PUBLISHABLE_KEY;
# with SECRET_KEY the accounts are deleted afterwards.
# Run scripts/check-server.sh first: it builds the computer player.
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -z "${API_URL:-}" ]]; then
  eval "$(npx --yes supabase@3.8.0 status -o env < /dev/null | grep -E '^(API_URL|PUBLISHABLE_KEY|SECRET_KEY)=')"
fi
export API_URL PUBLISHABLE_KEY SECRET_KEY="${SECRET_KEY:-}"
cd scripts/local
deno run --allow-env --allow-net --allow-read=../../build online.ts
