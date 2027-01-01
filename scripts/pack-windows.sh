#!/usr/bin/env bash
# Packs build/windows into build/dots-windows.zip. Players unpack it anywhere and start dots.exe.
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf build/pack build/dots-windows.zip
mkdir -p build/pack/Dots/fonts
cp build/windows/dots.exe build/windows/server.json build/pack/Dots/
cp build/windows/fonts/* build/pack/Dots/fonts/
# `jar` and `zip` are not on every Windows, its own `tar` is, and it writes zip archives.
(cd build/pack && /c/Windows/System32/tar.exe -a -c -f ../dots-windows.zip Dots)
echo "windows: build/dots-windows.zip"
