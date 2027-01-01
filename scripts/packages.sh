# Sourced by the build scripts: where Blood has unpacked a package named in package.lock.
package_dir() {
  local hash cache
  hash="$(sed -n "/^ *name: \"$1\"\$/,/^ *hash:/s/^ *hash: \"blake3:\(.*\)\"\$/\1/p" package.lock | head -1)"
  [[ -n "$hash" ]] || { echo "package.lock has no $1" >&2; return 1; }
  if [[ -n "${BLOOD_CACHE_DIR:-}" ]]; then cache="$BLOOD_CACHE_DIR"
  elif [[ -n "${LOCALAPPDATA:-}" ]]; then cache="$(cygpath -u "$LOCALAPPDATA")/blood/cache"; else cache="${XDG_CACHE_HOME:-$HOME/.cache}/blood"; fi
  [[ -d "$cache/v1/pkgs/$hash" ]] || blood pkg fetch > /dev/null
  [[ -d "$cache/v1/pkgs/$hash" ]] || { echo "$1 is not in $cache" >&2; return 1; }
  echo "$cache/v1/pkgs/$hash"
}
