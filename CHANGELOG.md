# Changelog

All notable changes to this project are documented here.

## [1.0.0] — 2026-12-07

### Added
- Native Android build targeting `aarch64-linux-android` (arm64-v8a), tested on a Samsung Galaxy S23.
- Mobile UI: bottom navigation bar with 6 items, compact reader layout, settings moved into the overflow menu.
- Bilingual README (`README.md` in English, `README.es.md` in Spanish) focused on the Android port.
- Android build instructions using `tauri android build --apk --debug --target aarch64`.

### Changed
- `src-tauri/Cargo.toml` and root `Cargo.toml`: `crate-type` set to `staticlib`/`cdylib`, `mobile_entry_point` enabled, SQLite bundled.
- `src-tauri/src/lib.rs`: `android_root` data directory, `mobile_entry_point`, `cfg(desktop)` guards for fullscreen/unminimize.
- `ui/src/main.tsx`: `MobileNav` bottom bar; rail hidden on mobile.
- `ui/src/app.tsx`: second-display references removed; `showImage`/`closeImage` kept.
- `ui/src/lib/api.ts`: `openDisplay`/`closeDisplay` removed.
- `ui/src/lib/settings.ts`: `loadSecondDisplay`/`saveSecondDisplay` removed.
- `ui/src/components/player-host.tsx`: mirror/sendState references cleaned up.
- `ui/src/styles.css`: mobile comfort block.
- `ui/src/views/home.tsx`, `settings/data.tsx`, `settings/interface.tsx`: mobile adjustments.

### Removed
- Second-display feature entirely (UI, Rust backend, settings, tests): `display.tsx`, `display.ts`, `display.test.ts`.
- Desktop-only packaging artifacts references from documentation.

### License
- GPL-3.0-only (inherited from pergament-project/pergament).
