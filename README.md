# Pergament (Android)

[English](README.md) · [Español](README.es.md)

An Android (arm64) reader for `.jwpub` publications, ported from [pergament-project/pergament](https://github.com/pergament-project/pergament). It runs on Android devices (tested on a Samsung Galaxy S23) and keeps the core reading experience: today's text, the Bible with a study pane, your library, meeting material, and your notes and highlights.

Pergament is unofficial. Read [Before you use it](#before-you-use-it) first.

## Android build (aarch64 / arm64-v8a)

Requirements: Android SDK, NDK 27.x, JDK 17, Rust + cargo, Bun.

```sh
cd pergament
export ANDROID_HOME="/path/to/Android/Sdk"
export NDK_HOME="$ANDROID_HOME/ndk/27.3.13750724"
export JAVA_HOME="/path/to/jdk-17"
export PATH="$HOME/.cargo/bin:$PATH"
./node_modules/.bin/tauri android build --apk --debug --target aarch64 --ci
```

The APK is written to `src-tauri/gen/android/app/build/outputs/apk/universal/debug/`.

Install it on your device:

```sh
adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/*.apk
```

## Features

- **Home:** today's text, favorites, the Teaching Toolbox and What's New.
- **Bible:** book tiles, chapter grid and book overviews, with a study pane (outline, footnotes, cross references, study notes, Research Guide).
- **Library:** catalog publications, video and audio, downloads and updates.
- **Search:** offline search across downloaded publications and Bibles.
- **Meetings:** the week's workbook program and Watchtower study article.
- **Personal Study:** highlights in six colors, Markdown notes with tags, bookmarks.
- **Backups:** `.jwlibrary` files (same format as JW Library).

The UI is adapted for mobile: bottom navigation bar, compact reader layout, settings in the overflow menu. The second-display feature was removed.

## Before you use it

Pergament is not affiliated with or endorsed by Jehovah's Witnesses or the Watch Tower Bible and Tract Society. "JW Library" is their trademark.

- **Your own publications only.** The repository contains none.
- **Clean-room.** Nothing was decompiled.
- **Free, non-commercial, no telemetry.** It only connects to jw.org's public catalog and download services, and only when you ask it to.

## License

GPL-3.0-only, see [LICENSE](LICENSE). The fonts are under the SIL Open Font License 1.1.
