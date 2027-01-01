# 0010. Text input

**Problem.** A nickname needs a keyboard on the screen of a phone, the clipboard and input methods. A game that draws everything itself has none of these.

**Choice.** The field belongs to `ui` on every platform, and each host connects it to the system.

* **Windows:** `ui.Window` does everything.
* **Android:** `ui.android.Editor` connects the field in use to the keyboard. Its height comes as an inset.
* **Browser:** `ui.web` leaves the text of a field to the page and does not draw it. So `shell.js` puts a real `<input>` over every field. It shows the text, the hint and the caret, while the game draws the frame around it. The binding `editor.js` comes from Blood and is checked by its checksum in `scripts/build-web.sh`.

**The text stays as typed.** When the game changes the text during typing, for example to capital letters, a fast keyboard loses letters. A room code is therefore read out of the text and not written back.

**Keyboard on a phone.** A phone on its side has about 140 points left above the keyboard. There a screen keeps only its top bar and the line being written (`App.is_squeezed`), and Enter does what the main button does.
