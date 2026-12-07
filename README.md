# Pergament (Android port)

Unofficial reader and annotator for `.jwpub` publications, ported to Android
with **Tauri 2 + Rust**. It keeps the core reading experience (today's text,
Bible with study pane, library, meetings, personal study, notes and highlights)
and adapts it to a touch-first, single-window Android app.

> Pergament is unofficial. Use at your own discretion.

## Screenshots

| Home (light) | Home (dark) |
|---|---|
| ![Home light](docs/screenshots/01-home-light.png) | ![Home dark](docs/screenshots/01-home-dark.png) |

| Bible study pane | Personal study |
|---|---|
| ![Bible study pane](docs/screenshots/03-bible-study-pane-light.png) | ![Personal study](docs/screenshots/08-personal-study-light.png) |

| Library | Meetings |
|---|---|
| ![Library](docs/screenshots/04-library-light.png) | ![Meetings](docs/screenshots/05-meetings-light.png) |

More in [`docs/screenshots`](docs/screenshots). All content shown is invented.

## Features

- **Home:** today's text, favorites, Teaching Toolbox and What's New.
- **Bible:** book tiles, chapter grid, overviews, cross references, footnotes,
  study notes and Research Guide.
- **Library:** catalog publications, video/audio, downloads and updates, with a
  built-in player.
- **Meetings:** weekly workbook program and Watchtower study article.
- **Personal study:** highlights in six colors, Markdown notes with tags,
  bookmarks and search.
- **Notes:** inline editor or full-screen note (configurable in Settings), with
  copy/preview and safe discard confirmation.
- **Settings:** language (English/Spanish), light/dark theme, layout and note
  opening mode.

## Install (Android)

Ready-to-install APKs are in [`builds/`](builds):

- `app-arm-32bit-debug.apk` — 32-bit (armv7)
- `app-arm64-64bit-debug.apk` — 64-bit (arm64)

Requirements: **Android 7.0 (API 24)** or newer. Install the APK matching your
device's architecture; enable installation from unknown sources when prompted.

## Build from source

```sh
# Frontend
bun install
bun run build

# Android (debug, split per ABI)
CARGO_PROFILE_DEV_DEBUG=0 ./node_modules/.bin/tauri android build \
  --apk --debug --target aarch64 armv7 --split-per-abi --ci
```

Requires the Android SDK/NDK, JDK 17 and Rust toolchain. The generated APKs
land in `src-tauri/gen/android/app/build/outputs/apk/`.

## Project layout

```
.
├── ui/            # Frontend (React + Vite)
├── src-tauri/     # Rust backend + Android project (gen/android)
├── docs/          # Screenshots and documentation
├── builds/        # Prebuilt APKs
└── CHANGELOG.md   # Android port changelog
```

## Changelog

See [`CHANGELOG.md`](CHANGELOG.md) for the full Android port history (0.1.0 → 0.4.0).

## Upstream

This repository is the Android port. The desktop (Linux/Windows/macOS) project
lives at [pergament-project/pergament](https://github.com/pergament-project/pergament).

## License

GPL-3.0-only. See [LICENSE](LICENSE).