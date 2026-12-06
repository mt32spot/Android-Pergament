#!/usr/bin/env bash
set -euo pipefail
# Build Pergament for Android (arm64) from a clean clone of this fork.
# Prereqs: Rust + cargo, Android SDK/NDK, JDK 17, Bun, Tauri CLI (bun install).
cd "$(dirname "$0")/.."

git apply patches/android-port.patch
cd src-tauri
cargo fmt 2>/dev/null || true
cd ..

# Frontend bundle
bun install
bun run build

# APK (arm64 / aarch64)
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export NDK_HOME="${NDK_HOME:-$ANDROID_HOME/ndk/27.3.13750724}"
./node_modules/.bin/tauri android build --apk --debug --target aarch64 --ci

echo "APK: src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk"
