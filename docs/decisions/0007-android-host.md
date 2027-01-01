# 0007. Android: `BloodView` in our own Activity, built without Gradle

**Problem.** `ui.android` of Blood 0.0.30 draws with Vulkan and can be used in two ways: as a whole application without Java, or as a View inside an Activity. The game needs edge-to-edge drawing, the theme of the system, a saved match and a Back button. It must fit every phone and tablet with one file.

**Options.**

1. The application without Java. Less code, but no saved state and no theme.
2. `BloodView` in an Activity, built by Gradle.
3. The same, built directly with the tools of the Android SDK.

**Choice.** The third one.

* `hosts/android/android.blood` has the exports that `BloodView` calls. `GameActivity.java` only holds the View and tells the theme.
* `scripts/build-android.sh` runs `blood`, `aapt2`, `javac`, `d8`, `zipalign` and `apksigner`.
* The layout is chosen by the size of the window in `packages/view/layout.blood`. Nothing asks for the model of the phone. A phone on its side has the sheet over the whole height and a panel with everything else on the right; the status bar hides there, because height is what that position lacks.

**Why.** There are four Java files and no Java libraries, so Gradle would add a download and a second build system and solve nothing. Revisit this when a Java library is needed.

**Workarounds.**

* A package that links the C renderer must have the C sources inside itself. The script copies them from Blood's package cache, where they are already checked against `package.lock`, to `hosts/android/native`, which is not in Git.
* `aapt2` on Windows writes paths of assets with backslashes, and Android then shows a system font without any error. The script adds the assets with `jar` instead.
* `BloodView` reads the density of the screen once. So the Activity is created again when the density changes, and the match comes back from the saved bytes. Turning the phone does not recreate it.
* The ink on the sheet never stops moving. Four seconds after the last touch the picture is drawn less often to spare the battery.
* A saved match is a list of moves and is opened by replaying them by the rules, so damaged bytes cannot give an impossible position (`packages/match/saved.blood`).

**Touch.** A tap only offers a dot, "Підтвердити хід" places it, because a finger covers several crossings. Two fingers zoom and move the sheet and never place a dot. After the bar changes, the button that ends the match does not listen for half a second.

**Measured** on 2027-01-01 on a Poco X8 Pro Max (Android API 37, 1280 by 2772, 120 Hz):

| What | Result |
| --- | --- |
| Size of the APK | 1.8 MB: 1.3 MB the library, 0.35 MB the font, 0.13 MB Java |
| Room on the phone after installing | 1.8 MB, the library is not unpacked; 14 KB of data |
| Cold start | 0.24 s |
| While a finger moves over the sheet | 120 frames a second |
| At rest | 24 frames a second |
| Memory | about 120 MB, 57 MB of it graphics |

Checked there: a capture, pinch, turning the phone, the match after the process was killed, a small screen and a tablet by changing the size of the screen with `adb shell wm`. Not checked: any other phone, a real tablet, 60 Hz screens, and Android older than API 37.

**Left for later.** A release key instead of the debug key, and a smaller font file.
