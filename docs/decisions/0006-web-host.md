# 0006. Our own browser shell around `ui.web`

**Problem.** `ui.web` of Blood 0.0.30 runs our screens in a browser, but the ready page it comes with is not enough for the game:

1. Its renderer ignores triangles, so filled shapes do not appear.
2. It knows only a fixed list of system fonts.
3. Text is measured as 7 points a letter, whatever the letter and the size.
4. Its page does not pass arrow keys and Enter on, and it draws only when asked, while our ink never stops.
5. A Blood package cannot hand its JavaScript files to a build.

**Options.** Write our own renderer in JavaScript. Or wait for newer versions. Or keep the renderer and the window of `ui.web` and replace only the page.

**Choice.** The last one.

* `hosts/web/shell/shell.js` is our page: canvases, fonts, pointer, wheel, keys, theme and the frame loop. It holds no rules and no drawing decisions.
* Captured land is filled with wide opaque strokes on every platform (`packages/view/sheet_draw.blood`), so there is one way to draw it.
* `packages/view/metrics.blood` has the widths of Geologica's letters, and every layout uses it instead of asking the UI library.
* `scripts/build-web.sh` takes four scripts and the shader from the compiler's repository at the version pinned in `workspace.blood`, checks their SHA-256, and adds our three font faces to the font table. It stops if the table looks different.

**Why.** The renderer of `ui.web` already has both WebGPU and a fallback to Canvas 2D. Replacing one page is much less code to keep than a renderer.

**Price.** Each upgrade of Blood needs new checksums and a look at these five points. The first build needs the network. `ui.web` needs `allow_ffi` in the lock file, as `ui` does.

**Checked** on 2027-01-01, a match with a capture on a Windows computer: Chrome with WebGPU, and the built-in browser of the desktop app without it (Canvas 2D, about 160 frames a second at 1280 by 800). Firefox, Safari and phones have not been tried.

**Left for later.** The parallel HTML layer for screen readers, pinch zoom, and two-step placing by touch. Blood's MIT notice must be published together with these files when the game goes to GitHub Pages.

**Revisit** when `ui.web` draws triangles, loads fonts and measures text.
