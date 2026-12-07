# Pergament (Android)

[English](README.md) · [Español](README.es.md)

Un lector para Android (arm64) de publicaciones `.jwpub`, portado desde [pergament-project/pergament](https://github.com/pergament-project/pergament). Funciona en dispositivos Android (probado en un Samsung Galaxy S23) y mantiene la experiencia de lectura esencial: texto del día, la Biblia con panel de estudio, tu biblioteca, el material para las reuniones y tus notas y resaltados.

Pergament no es oficial. Lee primero [Antes de usarlo](#antes-de-usarlo).

## Compilación para Android (aarch64 / arm64-v8a)

Requisitos: Android SDK, NDK 27.x, JDK 17, Rust + cargo, Bun.

```sh
cd pergament
export ANDROID_HOME="/ruta/al/Android/Sdk"
export NDK_HOME="$ANDROID_HOME/ndk/27.3.13750724"
export JAVA_HOME="/ruta/al/jdk-17"
export PATH="$HOME/.cargo/bin:$PATH"
./node_modules/.bin/tauri android build --apk --debug --target aarch64 --ci
```

El APK se escribe en `src-tauri/gen/android/app/build/outputs/apk/universal/debug/`.

Instálalo en tu dispositivo:

```sh
adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/*.apk
```

## Funciones

- **Inicio:** texto del día, favoritos, la Caja de herramientas para la enseñanza y Novedades.
- **Biblia:** fichas de libros, cuadrícula de capítulos y resúmenes, con panel de estudio (esquema, notas al pie, referencias cruzadas, notas de estudio, Guía de investigación).
- **Biblioteca:** publicaciones del catálogo, video y audio, descargas y actualizaciones.
- **Búsqueda:** búsqueda sin conexión en publicaciones y Biblias descargadas.
- **Reuniones:** programa de la semana del libro de estudio y artículo de estudio de La Atalaya.
- **Estudio personal:** resaltados en seis colores, notas en Markdown con etiquetas, marcadores.
- **Copias de seguridad:** archivos `.jwlibrary` (mismo formato que JW Library).

La interfaz se adaptó para móvil: barra de navegación inferior, diseño compacto del lector, configuración en el menú de desbordamiento. Se eliminó la función de segunda pantalla.

## Antes de usarlo

Pergament no está afiliado ni respaldado por los Testigos de Jehová ni por la Sociedad Watch Tower de Biblias y Tratados. "JW Library" es su marca registrada.

- **Solo tus propias publicaciones.** El repositorio no contiene ninguna.
- **Ingeniería limpia.** No se descompiló nada.
- **Gratis, no comercial, sin telemetría.** Solo se conecta al catálogo público y a los servicios de descarga de jw.org, y solo cuando se lo pides.

## Licencia

GPL-3.0-only, ver [LICENSE](LICENSE). Las fuentes están bajo la SIL Open Font License 1.1.
