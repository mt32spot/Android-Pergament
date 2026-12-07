# Android port (EN / ES)

## English

This fork adds an **Android (arm64 / aarch64)** target to Pergament using
Tauri 2's mobile support. Desktop (Linux/Windows/macOS) behaviour is
unchanged.

### What changed

- `src-tauri/Cargo.toml`: `crate-type` now includes `staticlib`/`cdylib`
  (required by the Android linker); SQLite is bundled on Android/Windows.
- `Cargo.toml`: SQLite is bundled on Android/Windows (no system libsqlite3).
- `src-tauri/src/lib.rs` (via `patches/android-port.patch`):
  - `#[cfg_attr(mobile, tauri::mobile_entry_point)]` on `run()`.
  - Desktop-only window APIs (`fullscreen`, `unminimize`) gated with
    `#[cfg(desktop)]`.
  - Data/cache directory: on Android use the app's private
    `/data/user/0/<package>` (`dirs` has no XDG there and `/data/local/tmp`
    is not writable), resolved from `/proc/self/cmdline`.

### Build

```sh
# 1. apply the source patch
git apply patches/android-port.patch

# 2. toolchain (once)
rustup target add aarch64-linux-android
# Android SDK + NDK 27, JDK 17, Bun, then:
bun install

# 3. frontend + APK
bun run build
export ANDROID_HOME=$HOME/Android/Sdk
export ANDROID_SDK_ROOT=$ANDROID_HOME
export NDK_HOME=$ANDROID_HOME/ndk/27.3.13750724
./node_modules/.bin/tauri android build --apk --debug --target aarch64 --ci
```

The APK lands at
`src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`
and installs on `arm64-v8a` devices (e.g. Samsung Galaxy S23).

### Notes / limitations

- `tauri android dev` (dev server over LAN) is **not** used: the phone
  cannot reach the PC's dev server through the firewall. The APK ships the
  frontend bundle instead.
- Data directory on Android is the app's private `/data/user/0/<package>`.
- Window-management commands (second display, note window) are no-ops on
  mobile.
- Verified on a Galaxy S23 (Android 14, arm64-v8a): installs, stays up and
  renders the reader. The desktop UI is usable but not yet adapted to
  compact screens.

## Español

Este fork añade soporte para **Android (arm64 / aarch64)** a Pergament
usando el soporte móvil de Tauri 2. El comportamiento en escritorio
(Linux/Windows/macOS) no cambia.

### Qué cambió

- `src-tauri/Cargo.toml`: `crate-type` incluye ahora `staticlib`/`cdylib`
  (requerido por el enlazador de Android); SQLite se incluye (bundled) en
  Android/Windows.
- `Cargo.toml`: SQLite se incluye (bundled) en Android/Windows (no hay
  libsqlite3 del sistema).
- `src-tauri/src/lib.rs` (vía `patches/android-port.patch`):
  - `#[cfg_attr(mobile, tauri::mobile_entry_point)]` en `run()`.
  - APIs de ventana solo de escritorio (`fullscreen`, `unminimize`) protegidas
    con `#[cfg(desktop)]`.
  - Directorio de datos/caché: en Android usa el directorio privado de la
    app `/data/user/0/<paquete>` (`dirs` no tiene XDG ahí y `/data/local/tmp`
    no es escribible), obtenido de `/proc/self/cmdline`.

### Compilación

```sh
git apply patches/android-port.patch
rustup target add aarch64-linux-android
bun install
bun run build
export ANDROID_HOME=$HOME/Android/Sdk
export ANDROID_SDK_ROOT=$ANDROID_HOME
export NDK_HOME=$ANDROID_HOME/ndk/27.3.13750724
./node_modules/.bin/tauri android build --apk --debug --target aarch64 --ci
```

El APK queda en
`src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`
y se instala en dispositivos `arm64-v8a` (p. ej. Samsung Galaxy S23).

### Notas / limitaciones

- No se usa `tauri android dev` (servidor de desarrollo por LAN): el
  teléfono no alcanza el servidor de la PC por el firewall. El APK incluye
  el bundle del frontend.
- El directorio de datos en Android es el privado de la app
  `/data/user/0/<paquete>`.
- Los comandos de gestión de ventanas (segunda pantalla, ventana de notas)
  no hacen nada en móvil.
- Verificado en un Galaxy S23 (Android 14, arm64-v8a): instala, se mantiene
  abierta y renderiza el lector. La UI de escritorio es usable pero aún no
  está adaptada a pantallas compactas.
