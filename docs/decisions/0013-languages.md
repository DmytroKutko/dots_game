# 0013. Languages without a library

**Problem.** The game speaks seven languages, and Blood has no localisation package.

**Choice.** `packages/l10n`: one list of words (`Word`) and one file for each language with a `match` over it. The compiler refuses a language that misses a word. `Lang.fill` puts a name or a number into a text, `Lang.count` knows the plurals: three forms in Ukrainian and Polish, two in the others, and zero is singular in French.

**Which language.** The host says what the system speaks (`language` note). English is for everybody whose language the game does not know. The player can choose another one in the settings.

**Length.** German and French texts are longer. Headings and labels of narrow buttons get smaller, paragraphs wrap by our own table of letter widths, and a test checks the other labels against the narrowest phone in every language. `dots.exe --scene NAME --language de --headless-render FILE` draws a screen in any language.

**Flags.** Windows has no flags among its emoji, so `packages/view/flags.blood` draws them like the icons. English has the British flag; the system's choice has a globe.

**Price.** All languages are in every build: the web game grew by about 100 KB, to 1.8 MB. The translations were not proofread by native speakers.

**To add one:** a name in `Lang`, a file beside `en.blood`, the plural rule and the forms in `lang.blood`, a flag in `flags.blood`, the tag in `hosts/windows/main.blood`, `WORDS` in `shell.js`, and `values-XX` for Android.
