# Pergament

[English](README.md) · [Español](README.es.md)

Lector silencioso para publicaciones `.jwpub`, con compilaciones nativas para Linux, Windows y **Android (arm64/arm)**. Tiene el texto del día, la Biblia con panel de estudio, tu biblioteca, el material para las reuniones y tus notas y resaltados. Compilaciones para arm64 (64-bit) y arm (32-bit) probadas directamente en un Samsung Galaxy S23 con Android 14.

Pergament es unofficial. Lee primero [Antes de usarlo](#antes-de-usarlo) first.

![Home](docs/screenshots/01-home-light.jpg)

Más en [docs/screenshots](docs/screenshots).

## Screenshots

| Home | Library | Meetings |
|---|---|---|
| ![Home](docs/screenshots/01-home-light.jpg) | ![Library](docs/screenshots/02-library-light.jpg) | ![Meetings](docs/screenshots/03-meetings-light.jpg) |
| Personal study | Settings | |
| ![Personal study](docs/screenshots/04-personal-light.jpg) | ![Settings](docs/screenshots/05-settings-light.jpg) | |

More in [docs/screenshots](docs/screenshots).

## Features

- **Home:** today's text, favorites, the Teaching Toolbox and What's New. The last two each have their own language. Favorites include all languages in their saved order and are kept in `userData.db`, with backups and sync.
- **Bible:** book tiles, chapter grid and book overviews. `Ctrl+G` goes to a reference such as `Heb 10:24`, and the arrow keys turn chapters. The study pane has the outline, footnotes, cross references, study notes and Research Guide. Bible links open the verses in all your translations side by side.
- **Library:** the catalog's publications, video and audio, what you have downloaded, and updates. Recordings play in a built-in player with quality, speed and subtitles.
- **Search:** search downloaded publications and Bibles offline, across the library or within a publication. Results open at the matching paragraph or verse. Indexing runs in the background and can take a while after downloads; the search view reports incomplete coverage and offers a retry. The index is separate from the read-only publication databases. Search relies on SQLite's word tokenizer, so results for languages without spaces between words can be limited.
- **Meetings:** the week's workbook program and Watchtower study article.
- **Personal Study:** highlights in six colors, Markdown notes with tags, and bookmarks, all searchable. Notes can move to their own window. There, `Ctrl+L` links a Bible reference and `Ctrl+P` also opens it.
- **Bookmarks:** the bookmark icon in a publication opens ten colored slots. In the reader, select an empty slot to bookmark the whole section or chapter. Click a verse or paragraph first to bookmark that block instead; click the chapter number, section heading or blank space to target the whole page again. Colored bookmark markers appear beside the saved locations. Select a saved bookmark to return to it; its menu can replace it with the current location or delete it. Each publication and language has its own slots, included in backups and sync.
- **Playlists:** in Personal Study, recordings from the library and your own videos, photos and audio, played in order. They use JW Library's format, import and export as `.jwplaylist`, and are included in backups and sync.
- **Backups:** `.jwlibrary` files, the same format JW Library uses. Restore one, or merge it with your data. Pergament also writes a rolling backup to the `backups` folder in the library folder when you close it and once a day, and keeps the newest ones.
- **Settings:** English, German, Portuguese (Brazil), French, Italian or Spanish; light or dark; a centered or full-width layout; an easy-to-read font; and a second display for the year text, recordings and pictures.

## Android (arm64 / arm)

Este fork añade compilaciones nativas para Android dirigidas a `aarch64-linux-android` (arm64-v8a) y `arm-linux-androideabihf` (armv7), probadas directamente en un Samsung Galaxy S23. La interfaz se adaptó para móvil: barra de navegación inferior, lector compacto y la configuración movida al menú de desbordamiento. Se eliminó la función de segunda pantalla.

Compilar los APKs:

```sh
cd pergament
export ANDROID_HOME="/ruta/al/Android/Sdk"
export NDK_HOME="$ANDROID_HOME/ndk/27.3.13750724"
export JAVA_HOME="/ruta/al/jdk-17"
export PATH="$HOME/.cargo/bin:$PATH"
./node_modules/.bin/tauri android build --apk --debug --target aarch64 armv7 --split-per-abi --ci
```

Los APKs se escriben en `pergament/builds`:
- `app-arm-32bit-debug.apk` (aproximadamente 47 MB)
- `app-arm64-64bit-debug.apk` (aproximadamente 63 MB)

## Instalación (Android)

Las releases están en la [página de releases](https://github.com/mt32spot/Android-Pergament/releases). Comprueba cada descarga con el resumen SHA-256 que aparece junto a ella antes de instalarla.

- APKs de 32 bits y 64 bits disponibles en la sección de releases.
- Instala con `adb install -r builds/app-arm64-64bit-debug.apk` o `adb install -r builds/app-arm-32bit-debug.apk`.

**Windows (x86_64):** extrae el zip portátil y ejecuta `pergament-app.exe`. Se necesita el [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/); ya está instalado en la mayoría de los sistemas Windows.

**Paquetes Linux** (x86_64):

```sh
sudo apt install ./Pergament-X.Y.Z-linux-x86_64.deb     # Debian, Ubuntu
sudo dnf install ./Pergament-X.Y.Z-linux-x86_64.rpm     # Fedora
./Pergament-X.Y.Z-linux-x86_64.AppImage
flatpak install --user Pergament-X.Y.Z-linux-x86_64.flatpak
```

Instalar el `.deb` también añade el repositorio apt de Pergament (`https://pergament-project.github.io/pergament/apt/`), por lo que las versiones posteriores llegan con la actualización normal del sistema. El repositorio está firmado con la clave `71162C8E5F5EFABAA6ECB400A8001EBD72C3A8BF`. `sudo apt remove pergament` elimina el repositorio también; lo mismo hace `apt purge`.

**Mac (Apple Silicon):** abre el `.dmg` y arrastra Pergament a Aplicaciones. La aplicación no está firmada, así que la primera vez haz clic derecho y elige Abrir.

**Nix:** `nix profile install github:pergament-project/pergament`

**From source:** clona el repositorio y ejecuta `scripts/install.sh`. Usa Nix si lo tienes, y de lo contrario compila con cargo y bun. Ejecútalo con `--dry-run` para ver lo que haría.

## Distribución del proyecto

```
.
├── ui/            # Frontend (React + Vite)
├── src-tauri/     # Rust backend + Android project (gen/android)
├── docs/          # Capturas y documentación
├── builds/        # APKs precompilados
└── CHANGELOG.md   # Historial de cambios del port a Android
```

## Registro de cambios

Ver [`CHANGELOG.md`](CHANGELOG.md) para el historial completo del port a Android (0.1.0 → 0.4.0).

## Upstream

Este repositorio es el port a Android. El proyecto de escritorio (Linux/Windows/macOS) vive en [pergament-project/pergament](https://github.com/pergament-project/pergament).

## Licencia

GPL-3.0-only, ver [LICENSE](LICENSE). Las fuentes están bajo la SIL Open Font License 1.1.

El proyecto no tiene permiso de los titulares de los derechos. Su uso se tolera como mucho, lo que puede cambiar en cualquier momento. Úsalo bajo tu propio riesgo: viene sin garantía y tú eres responsable de comprobar que tu uso es legal donde vives. Las únicas compilaciones oficiales son las de la página de releases de GitHub.