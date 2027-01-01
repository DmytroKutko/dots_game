#!/usr/bin/env bash
# Builds the Windows game into build/windows: dots.exe and the fonts beside it.
set -euo pipefail
cd "$(dirname "$0")/.."

out="build/windows"
mkdir -p "$out/fonts"
cp assets/fonts/* "$out/fonts/"
blood build dots.windows.main --release -o "$out/dots.exe"
./scripts/server-env.sh "${DOTS_ENV:-dev}" "$out"
