#!/usr/bin/env bash
# Builds the Windows game into build/windows: dots.exe and the fonts beside it.
set -euo pipefail
cd "$(dirname "$0")/.."

out="build/windows"
mkdir -p "$out/fonts"
cp assets/fonts/* "$out/fonts/"
# Blood builds for processors with AVX2 by default. Cheap ones went without it until 2020.
BLOOD_CPU=x86-64-v2 blood build dots.windows.main --release -o "$out/dots.exe"
./scripts/server-env.sh "${DOTS_ENV:-dev}" "$out"
