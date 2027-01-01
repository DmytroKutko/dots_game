#!/usr/bin/env bash
# Writes DIR/server.json, which tells a built game its server: scripts/server-env.sh dev|prod DIR
#   dev   the local Supabase in Docker, started with `npx supabase@3.8.0 start`
#   prod  the hosted project from .env.prod, see .env.prod.example
# PAGE_URL, if set, is where the game opens in a browser: links to rooms lead there.
# Only addresses and the publishable key get there. Both are meant to be seen by everybody: what a player
# may do is decided by the database and the functions.
set -euo pipefail
cd "$(dirname "$0")/.."

env="$1"
out="$2"
case "$env" in
  dev)
    # The publishable key of a local stack is the same on every computer; without Docker the game still builds.
    if found="$(npx --yes supabase@3.8.0 status -o env < /dev/null 2> /dev/null)"; then
      eval "$(grep -E '^(API_URL|PUBLISHABLE_KEY)=' <<< "$found")"
    else
      echo "server: the local Supabase is not running, so this build can only play offline" >&2
      API_URL="" PUBLISHABLE_KEY=""
    fi
    ;;
  prod)
    if [[ -f .env.prod ]]; then set -a; source .env.prod; set +a; fi
    : "${API_URL:?set API_URL, or copy .env.prod.example to .env.prod}" "${PUBLISHABLE_KEY:?set PUBLISHABLE_KEY}"
    ;;
  *) echo "unknown environment: $env (dev or prod)" >&2; exit 2 ;;
esac
page=""
if [[ "$env" == prod ]]; then page="${PAGE_URL:-}"; fi
if [[ "$PUBLISHABLE_KEY" == sb_secret_* ]]; then echo "this is a secret key: it must never get into a game" >&2; exit 1; fi
mkdir -p "$out"
printf '{"env":"%s","url":"%s","key":"%s","page":"%s"}\n' "$env" "$API_URL" "$PUBLISHABLE_KEY" "$page" > "$out/server.json"
echo "server: $env ${API_URL:-none}"
