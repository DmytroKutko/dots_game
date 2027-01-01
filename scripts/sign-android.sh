#!/usr/bin/env bash
# Signs an aligned APK with the permanent key: scripts/sign-android.sh IN OUT
#   ANDROID_KEY_FILE      the key store, see scripts/new-android-key.sh
#   ANDROID_KEY_PASSWORD  its password
# Android updates a game only when the new one has the same key, so a lost key means a new game for everybody.
set -euo pipefail
: "${ANDROID_KEY_FILE:?}" "${ANDROID_KEY_PASSWORD:?}"
signer="${ANDROID_HOME:?set ANDROID_HOME to the Android SDK}/build-tools/36.0.0/lib/apksigner.jar"
java -jar "$signer" sign --ks "$ANDROID_KEY_FILE" --ks-type PKCS12 --ks-pass env:ANDROID_KEY_PASSWORD --out "$2" "$1"
java -jar "$signer" verify --print-certs "$2" | grep 'SHA-256'
