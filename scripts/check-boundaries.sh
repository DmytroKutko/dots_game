#!/usr/bin/env bash
# The compiler refuses undeclared dependencies and, with `caps: []`, host access that a package
# provides itself. It still lets a pure package *ask* for host services through `needs`, so this
# script refuses that, and a pure package whose manifest lost `caps: []`.
set -euo pipefail
cd "$(dirname "$0")/.."

pure="store rules bot judge settings match online l10n"
failed=0
for name in $pure; do
  dir="packages/$name"
  [[ -d "$dir" ]] || continue
  if ! grep -qE '^    caps: \[\]$|, caps: \[\] \}$' "$dir/package.blood"; then
    echo "$dir/package.blood: a pure package must declare caps: []"
    failed=1
  fi
  # Tests may use in-memory host services; comments may mention anything.
  found="$(grep -rnE 'std\.(sys|os|perf|Unsafe|tasks)\b|\bui\.' "$dir" --include='*.blood' --exclude='*_tests.blood' | grep -vE ':[0-9]+: *//' || true)"
  if [[ -n "$found" ]]; then
    echo "$found"
    echo "$dir: a pure package must not use host services or the UI"
    failed=1
  fi
done
[[ $failed -eq 0 ]] && echo "boundaries: ok"
exit $failed
