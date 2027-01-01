#!/usr/bin/env bash
# Builds the judge as WebAssembly and puts it beside the Supabase function.
set -euo pipefail
cd "$(dirname "$0")/.."

blood build dots.server --target wasm32-unknown-unknown --emit cdylib --release -o supabase/functions/match/judge.wasm
