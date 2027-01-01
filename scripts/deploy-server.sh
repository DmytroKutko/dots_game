#!/usr/bin/env bash
# Brings the hosted Supabase project up to date: migrations first, then the functions that rely on them.
# Called for a release by .github/workflows/publish.yml. Needs SUPABASE_PROJECT_ID and SUPABASE_ACCESS_TOKEN.
# Settings of the project (`supabase config push`) change rarely and are left to a person.
set -euo pipefail
cd "$(dirname "$0")/.."

: "${SUPABASE_PROJECT_ID:?set SUPABASE_PROJECT_ID}" "${SUPABASE_ACCESS_TOKEN:?set SUPABASE_ACCESS_TOKEN, see docs/decisions/0012-publishing.md}"
supabase() { npx --yes supabase@3.8.0 "$@"; }

./scripts/build-server.sh
supabase db push --remote="$SUPABASE_PROJECT_ID" --yes
supabase functions deploy --use-api --remote="$SUPABASE_PROJECT_ID" --yes
