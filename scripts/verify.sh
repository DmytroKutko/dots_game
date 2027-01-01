#!/usr/bin/env bash
# Everything that must pass before a push. CI runs the same script.
set -euo pipefail
cd "$(dirname "$0")/.."

# Windows shows the version of its package in the properties of dots.exe; the other games read VERSION.
version="$(cut -d+ -f1 VERSION)"
grep -q "version: \"$version\"" hosts/windows/package.blood ||
  { echo "version: hosts/windows/package.blood must say $version, as VERSION does" >&2; exit 1; }

./scripts/check-boundaries.sh
blood check
blood lint
blood test
