#!/usr/bin/env bash
# Builds the Blood part of the server as WebAssembly for the Supabase functions.
set -euo pipefail
cd "$(dirname "$0")/.."

blood build dots.server --target wasm32-unknown-unknown --emit cdylib --release -o supabase/functions/_shared/game.wasm
