# Build and run from source

Install Blood at the version pinned in [`workspace.blood`](../workspace.blood). On Windows run these in Git Bash.

```sh
./scripts/build-windows.sh && ./build/windows/dots.exe
```

```sh
./scripts/build-web.sh && python -m http.server 8791 --bind 127.0.0.1 --directory build/web
```

The second one serves the game at <http://127.0.0.1:8791>.

For Android 9 and newer on 64-bit ARM, with the Android SDK, its NDK and Java 17. Set `ANDROID_HOME` first and connect a phone with USB debugging:

```sh
./scripts/build-android.sh && adb install -r build/android/dots.apk
```

## The server

A build talks to one server. Without any setting it is the local one, which needs Docker:

```sh
npx supabase@3.8.0 start
```

For a hosted Supabase project copy `.env.prod.example` to `.env.prod`, fill in the address and the publishable key, and build with `DOTS_ENV=prod`:

```sh
DOTS_ENV=prod ./scripts/build-windows.sh
```

The server must be running when the game is built: its address goes into the build. A phone reaches the local server through USB after `adb reverse tcp:55321 tcp:55321`.

## Before a push

```sh
./scripts/verify.sh
```
