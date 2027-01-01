#!/usr/bin/env bash
# Builds build/android/dots.apk, one file for every 64-bit ARM phone and tablet from Android 9.
# Needs the Android SDK with its NDK, and Java 17. Gradle is not used: there are a few Java files and no
# libraries. The APK is signed with the debug key, so it is for trying out;
# a release signs build/android/aligned.apk with scripts/sign-android.sh.
set -euo pipefail
cd "$(dirname "$0")/.."

sdk="${ANDROID_HOME:?set ANDROID_HOME to the Android SDK}"
tools="$sdk/build-tools/36.0.0"
platform="$sdk/platforms/android-36/android.jar"
if [[ -z "${ANDROID_NDK_HOME:-}" ]]; then
  ANDROID_NDK_HOME="$(ls -d "$sdk"/ndk/* | sort -V | tail -1)"
  export ANDROID_NDK_HOME
fi
name="$(cut -d+ -f1 VERSION)"
code="$(cut -d+ -f2 VERSION)"
out="build/android"
app="hosts/android/app"
rm -rf "$out"
mkdir -p "$out/classes" "$out/gen" "$out/stage/lib/arm64-v8a" "$out/stage/assets/fonts"

# Our library is compiled together with the C renderer of `ui.android`. Blood keeps packages unpacked and
# checked against package.lock; C sources must lie inside our package, so they are copied there.
source scripts/packages.sh
ui="$(package_dir ui)"
view="$(package_dir ui.android)"
native="hosts/android/native"
rm -rf "$native"
mkdir -p "$native/android/host" "$native/mac"
cp "$ui"/*.h "$native/"
cp "$ui"/mac/ui_types.h "$native/mac/"
cp "$view"/*.h "$native/android/"
cp "$view"/host/*.c "$view"/host/*.h "$view"/host/*.inc "$native/android/host/"

blood build dots.android --target android-arm64 --emit cdylib --release -o "$out/stage/lib/arm64-v8a/libdots.so"

cp assets/fonts/* "$out/stage/assets/fonts/"
./scripts/server-env.sh "${DOTS_ENV:-dev}" "$out/stage/assets"
"$tools/aapt2" compile --dir "$app/res" -o "$out/res.zip"
# A debuggable game lets a computer look inside it, so only builds for the local server are.
debug=(--debug-mode)
if [[ "${DOTS_ENV:-dev}" == prod ]]; then debug=(); fi
"$tools/aapt2" link "$out/res.zip" -I "$platform" --manifest "$app/AndroidManifest.xml" \
  --version-name "$name" --version-code "$code" --java "$out/gen" "${debug[@]}" -o "$out/base.apk"
javac -nowarn -Xlint:none -source 17 -target 17 -classpath "$platform" -d "$out/classes" \
  $(find "$app/java" "$out/gen" "$view/java" -name '*.java')
d8="java -cp $tools/lib/d8.jar com.android.tools.r8.D8"
$d8 --release --min-api 28 --lib "$platform" --output "$out/stage" $(find "$out/classes" -name '*.class')

# `aapt2` on Windows writes paths of assets with backslashes, which Android cannot open, so `jar` adds them.
# The library and the fonts stay uncompressed, so that Android reads them straight from the APK.
(cd "$out/stage" && jar --update --file ../base.apk --no-compress classes.dex lib assets)
"$tools/zipalign" -P 16 -f 4 "$out/base.apk" "$out/aligned.apk"
key="$out/../debug.keystore"
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -storepass android -keypass android -alias debug -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Debug" > /dev/null 2>&1
fi
java -jar "$tools/lib/apksigner.jar" sign --ks "$key" --ks-pass pass:android --out "$out/dots.apk" "$out/aligned.apk"
echo "android: $out/dots.apk"
