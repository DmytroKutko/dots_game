#!/usr/bin/env bash
# Everything that must pass before a push. CI runs the same script.
set -euo pipefail
cd "$(dirname "$0")/.."

./scripts/check-boundaries.sh
blood check
blood lint
blood test
