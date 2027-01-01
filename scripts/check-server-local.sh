#!/usr/bin/env bash
# Asks the function on a running local Supabase (`npx supabase@3.8.0 start`) the recorded questions.
# Run scripts/check-server.sh first: it builds the module and records the matches.
set -euo pipefail
cd "$(dirname "$0")/.."

# Only for the local stack, whose keys are the same on every computer.
eval "$(npx --yes supabase@3.8.0 status -o env | grep -E '^(API_URL|SECRET_KEY)=')"
export API_URL SECRET_KEY
deno run --allow-env=API_URL,SECRET_KEY --allow-net=127.0.0.1,localhost --allow-read=build scripts/ask-local.ts
