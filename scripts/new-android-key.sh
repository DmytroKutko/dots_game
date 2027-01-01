#!/usr/bin/env bash
# Makes the permanent key of the Android game, once: scripts/new-android-key.sh DIR [--upload]
# DIR must be outside the repository. It gets dots.p12 and password.txt: keep a copy of both somewhere safe.
# --upload also puts them into the secrets of the GitHub environment `production`.
set -euo pipefail
dir="${1:?give a folder outside the repository}"
mkdir -p "$dir"
dir="$(cd "$dir" && pwd)"
root="$(cd "$(dirname "$0")/.." && pwd)"
[[ "$dir/" != "$root/"* ]] || { echo "the key must not lie in the repository" >&2; exit 1; }
[[ ! -e "$dir/dots.p12" ]] || { echo "$dir/dots.p12 exists already: a second key would make a different game" >&2; exit 1; }

umask 077
openssl rand -hex 24 | tr -d '\r\n' > "$dir/password.txt"
ANDROID_KEY_PASSWORD="$(cat "$dir/password.txt")"
export ANDROID_KEY_PASSWORD
keytool -genkeypair -keystore "$dir/dots.p12" -storetype PKCS12 -storepass:env ANDROID_KEY_PASSWORD -alias dots \
  -keyalg RSA -keysize 4096 -validity 18250 -dname "CN=Dots Game"
echo "key: $dir/dots.p12"
if [[ "${2:-}" == --upload ]]; then
  cd "$root"
  base64 < "$dir/dots.p12" | tr -d '\r\n' | gh secret set ANDROID_KEY --env production
  gh secret set ANDROID_KEY_PASSWORD --env production < "$dir/password.txt"
fi
