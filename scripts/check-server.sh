#!/usr/bin/env bash
# Builds the judge, records matches with a native build of it, and checks that the function and the
# WebAssembly build give the same answers. Needs Deno, but neither Docker nor Supabase.
set -euo pipefail
cd "$(dirname "$0")/.."

mkdir -p build
./scripts/build-judge.sh
blood build dots.recorder.main --release -o build/recorder.exe
./build/recorder.exe > build/recorded.txt
cd supabase/functions/match
deno fmt --check
deno lint
deno check ./*.ts
deno test --allow-read=.,../../../build
