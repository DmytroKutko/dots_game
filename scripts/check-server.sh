#!/usr/bin/env bash
# Builds the WebAssembly module, records matches with a native build of the judge, and tests every
# function. The module must give the same answers as the native build. Needs Deno, but neither Docker nor Supabase.
set -euo pipefail
cd "$(dirname "$0")/.."

mkdir -p build
./scripts/build-server.sh
blood build dots.player --target wasm32-unknown-unknown --emit cdylib --release -o build/player.wasm
blood build dots.recorder.main --release -o build/recorder.exe
./build/recorder.exe > build/recorded.txt
for name in match profile rooms lobby; do
  (
    cd "supabase/functions/$name"
    deno fmt --check . ../_shared
    deno lint . ../_shared
    deno check ./*.ts
    deno test --allow-read=.,../_shared,../../../build
  )
done
(
  cd scripts/local
  deno fmt --check
  deno lint
  deno check ./*.ts
  deno test --allow-env --allow-read=../../build
)
