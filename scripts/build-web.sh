#!/usr/bin/env bash
# Builds the browser game into build/web: our WebAssembly and shell, plus the window and the renderer of
# `ui.web`. A Blood package cannot hand its JavaScript to a build, so it is taken from the compiler's own
# repository at the pinned version and checked against the sums below. See docs/decisions/0006-web-host.md.
set -euo pipefail
cd "$(dirname "$0")/.."

version="$(sed -n 's/^ *toolchain: "\(.*\)"$/\1/p' workspace.blood)"
source="build/ui-web-$version"
out="build/web"
mkdir -p "$source" "$out/fonts"

sums="\
fe09dba4d08e9e22e303f25ca3af3ee6c626aa64086076e1f89bf0c4738d5f83  abi.js
b15b8615350ac233ab4683d7dc1cffe09e19bb938b9bd2dbac726eed774de260  trap.js
d8ceab26aa784ffce44fa2df7cdb8811f7628ef48cda073204a3cfb433a1f61e  window.js
5a2db62bf8aa4b379ae2436360dc5759ec880f1f38a16055b788adf0aef699c1  render.js
4d91aab651ea47ae55c2888cb21154d05db535785e6ea256674937c2bc4b0cd3  editor.js
8cfd20dd00f7b4085f0bbbf25aabb75e41e9e46623e1c8a57548c5e063fee27b  shaders.wgsl.inc"
if ! (cd "$source" && sha256sum --check --status <<< "$sums" 2> /dev/null); then
  for path in web/js/abi.js web/js/trap.js web/js/window.js web/js/render.js web/js/editor.js linux/shaders.wgsl.inc; do
    curl -fsSL --retry 3 "https://raw.githubusercontent.com/anomalyco/blood/v$version/pkg/ui/$path" -o "$source/${path##*/}"
  done
  (cd "$source" && sha256sum --check --quiet <<< "$sums")
fi

blood build dots.web --target wasm32-unknown-unknown --emit cdylib --release -o "$out/game.wasm"
cp hosts/web/shell/* "$source/abi.js" "$source/trap.js" "$source/editor.js" "$out/"
cp "$source/shaders.wgsl.inc" "$out/ui.wgsl"
cp assets/fonts/* "$out/fonts/"

# The renderer knows only system fonts. Faces 16 to 18 are ours, see packages/view/theme.blood.
faces="const FACES = {\n  16: '400 {s}px Geologica,sans-serif',\n  17: '600 {s}px Geologica,sans-serif',\n  18: '800 {s}px Geologica,sans-serif',"
sed "s/^const FACES = {\$/$faces/" "$source/render.js" > "$out/render.js"
grep -q Geologica "$out/render.js" || { echo "render.js has changed: our fonts were not added" >&2; exit 1; }
# `window.js` keeps the exports to itself; the notes of `dots.bridge` need two of our own.
sed 's/^    get dead() { return dead },$/&\n    exports: e, handle,/' "$source/window.js" > "$out/window.js"
grep -q 'exports: e, handle' "$out/window.js" || { echo "window.js has changed: the exports were not added" >&2; exit 1; }
./scripts/server-env.sh "${DOTS_ENV:-dev}" "$out"
echo "web: $out"
