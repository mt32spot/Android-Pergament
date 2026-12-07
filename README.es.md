# Pergament

[English](README.md) · [Español](README.es.md)

Un lector silencioso para publicaciones `.jwpub`, con compilaciones nativas para Linux, Windows y **Android (arm64)**. Tiene el texto del día, la Biblia con panel de estudio, tu biblioteca, el material para las reuniones y tus notas y resaltados. También hay una compilación sin probar para Mac con Apple Silicon.

Pergament no es oficial. Lee primero [Antes de usarlo](#antes-de-usarlo).

![Inicio con el texto del día, favoritos y la Caja de herramientas para la enseñanza](docs/screenshots/01-home-light.png)

Más en [docs/screenshots](docs/screenshots). Todo el contenido mostrado está inventado.

## Funciones

- **Inicio:** texto del día, favoritos, la Caja de herramientas para la enseñanza y Novedades. Las dos últimas tienen su propio idioma. Los favoritos incluyen todos los idiomas en el orden guardado y se conservan en `userData.db`, con copias de seguridad y sincronización.
- **Biblia:** fichas de libros, cuadrícula de capítulos y resúmenes de libros. `Ctrl+G` va a una referencia como `Heb 10:24`, y las flechas cambian de capítulo. El panel de estudio tiene el esquema, notas al pie, referencias cruzadas, notas de estudio y Guía de investigación. Los enlaces bíblicos abren los versículos en todas tus traducciones lado a lado.
- **Biblioteca:** las publicaciones del catálogo, video y audio, lo que has descargado y las actualizaciones. Las grabaciones se reproducen en un reproductor integrado con calidad, velocidad y subtítulos.
- **Búsqueda:** busca en las publicaciones y Biblias descargadas sin conexión, en toda la biblioteca o dentro de una publicación. Los resultados se abren en el párrafo o versículo coincidente. La indexación se ejecuta en segundo plano y puede tardar después de las descargas; la vista de búsqueda informa de la cobertura incompleta y ofrece reintentar. El índice es independiente de las bases de datos de solo lectura de las publicaciones. La búsqueda se basa en el tokenizador de palabras de SQLite, por lo que los resultados para idiomas sin espacios entre palabras pueden ser limitados.
- **Reuniones:** el programa de la semana del libro de estudio y el artículo de estudio de La Atalaya.
- **Estudio personal:** resaltados en seis colores, notas en Markdown con etiquetas y marcadores, todo buscable. Las notas pueden pasar a su propia ventana. Allí, `Ctrl+L` enlaza una referencia bíblica y `Ctrl+P` también la abre.
- **Marcadores:** el icono de marcador en una publicación abre diez casillas de colores. En el lector, selecciona una casilla vacía para marcar toda la sección o el capítulo. Haz clic primero en un versículo o párrafo para marcar ese bloque; haz clic en el número de capítulo, el encabezado de sección o el espacio en blanco para apuntar a toda la página de nuevo. Los marcadores de color aparecen junto a las ubicaciones guardadas. Selecciona un marcador guardado para volver a él; su menú puede reemplazarlo con la ubicación actual o eliminarlo. Cada publicación e idioma tiene sus propias casillas, incluidas en las copias de seguridad y la sincronización.
- **Listas de reproducción:** en Estudio personal, grabaciones de la biblioteca y tus propios videos, fotos y audio, reproducidos en orden. Usan el formato de JW Library, se importan y exportan como `.jwplaylist` y se incluyen en las copias de seguridad y la sincronización.
- **Copias de seguridad:** archivos `.jwlibrary`, el mismo formato que usa JW Library. Restaura uno o fusiónalo con tus datos. Pergament también escribe una copia de seguridad rotativa en la carpeta `backups` dentro de la carpeta de la biblioteca al cerrar y una vez al día, conservando las más recientes.
- **Configuración:** inglés, alemán, portugués (Brasil), francés, italiano o español; claro u oscuro; diseño centrado o de ancho completo; una fuente fácil de leer; y una segunda pantalla para el texto del año, las grabaciones y las imágenes.

## Android (arm64)

Este fork añade una compilación nativa para Android dirigida a `aarch64-linux-android` (arm64-v8a), probada directamente en un Samsung Galaxy S23. La interfaz se adaptó para móvil: barra de navegación inferior, diseño compacto del lector y la configuración movida al menú de desbordamiento. Se eliminó la función de segunda pantalla.

Compilar el APK:

```sh
cd pergament
export ANDROID_HOME="/ruta/al/Android/Sdk"
export NDK_HOME="$ANDROID_HOME/ndk/27.3.13750724"
export JAVA_HOME="/ruta/al/jdk-17"
export PATH="$HOME/.cargo/bin:$PATH"
./node_modules/.bin/tauri android build --apk --debug --target aarch64 --ci
```

El APK se escribe en `src-tauri/gen/android/app/build/outputs/apk/universal/debug/`.

## Instalación

Las versiones están en la [página de releases](https://github.com/pergament-project/pergament/releases). Comprueba cada descarga con el resumen SHA-256 que aparece junto a ella antes de instalarla.

**Windows (x86_64):** extrae el zip portátil y ejecuta `pergament-app.exe`. Se necesita el [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/); ya está instalado en la mayoría de los sistemas Windows.

**Paquetes Linux** (x86_64):

```sh
sudo apt install ./Pergament-X.Y.Z-linux-x86_64.deb     # Debian, Ubuntu
sudo dnf install ./Pergament-X.Y.Z-linux-x86_64.rpm     # Fedora
./Pergament-X.Y.Z-linux-x86_64.AppImage
flatpak install --user Pergament-X.Y.Z-linux-x86_64.flatpak
```

Instalar el `.deb` también añade el repositorio apt de Pergament (`https://pergament-project.github.io/pergament/apt/`), por lo que las versiones posteriores llegan con la actualización normal del sistema. El repositorio está firmado con la clave `71162C8E5F5EFABAA6ECB400A8001EBD72C3A8BF`. `sudo apt remove pergament` elimina el repositorio también; lo mismo hace `apt purge`.

**¿Ya instalado antes del traslado a la organización GitHub?** La antigua dirección APT puede dejar de funcionar. Ejecuta los comandos anteriores para reemplazar la fuente y actualizar la clave de firma, luego ejecuta `sudo apt update && sudo apt upgrade`. Esto también restaura las actualizaciones si tu paquete instalado aún usa la dirección antigua.

**Zip Linux:** descomprímelo y ejecuta `./install.sh`. Necesita WebKitGTK 4.1, GTK 3, libsoup 3, OpenSSL y SQLite. El video necesita `gstreamer1-libav` (`gstreamer1-libav` en Fedora); los paquetes anteriores ya lo incluyen.

Los videos y el audio que añades a una lista de reproducción desde el disco se reproducen solo donde GStreamer tiene el plugin Tauri `asset://` (`gst-plugin-tauri`). El paquete Nix lo incluye. Los paquetes deb, rpm, AppImage y zip pueden incluirlo compilando con la función `gst-plugin`: `cargo build --release --features gst-plugin -p pergament-app`. La aplicación ya permite que WebKitGTK use el esquema `asset` (`WEBKIT_GST_ALLOWED_URI_PROTOCOLS`). En los paquetes sin el plugin, las fotos de las listas funcionan y estos archivos se añaden y listan, pero puede que no se reproduzcan hasta que ese plugin esté instalado.

**Mac (Apple Silicon):** abre el `.dmg` y arrastra Pergament a Aplicaciones. La aplicación no está firmada, así que la primera vez haz clic derecho y elige Abrir.

**Nix:** `nix profile install github:pergament-project/pergament`

**Desde el código fuente:** clona el repositorio y ejecuta `scripts/install.sh`. Usa Nix si lo tienes, y de lo contrario compila con cargo y bun. Ejecútalo con `--dry-run` para ver lo que haría.

## Sincronización entre ordenadores

Configuración > Biblioteca y datos > "Copias de seguridad y sincronización automáticas" puede mantener varios ordenadores al día. Elige una carpeta que Nextcloud, Syncthing, Dropbox u otra aplicación de sincronización ya mantenga sincronizada. Cada ordenador escribe su propio archivo allí, fusiona los archivos de los demás cuando cambian y los borrados se propagan. Pergament solo lee y escribe esa carpeta; la aplicación de sincronización mueve los archivos.

- Si el archivo de otro ordenador borraría muchos de tus elementos, todavía no se borra nada. Pergament pregunta primero: "Aplicar borrados" o "Conservar mis datos". "Conservar mis datos" protege solo este ordenador. Para recuperar los elementos en el otro, restaura allí una copia de seguridad.
- Una edición siempre gana a un borrado. Cuando dos ordenadores cambiaron el mismo elemento de forma diferente, ambos terminan con la misma versión. "Mostrar conflictos" lista estos casos.
- Si los datos de este ordenador se pierden o restablecen mientras la sincronización sigue activa, cuenta como un ordenador nuevo y recupera todo de los demás.
- Restaurar una copia de seguridad, o aplicar borrados, escribe primero una copia de seguridad de los datos, incluso con las copias automáticas desactivadas. Restaurar también cambia los datos en los otros ordenadores sincronizados, y el diálogo de restauración lo indica.
- "Dejar de sincronizar" deja la carpeta tal cual y conserva tus datos. Si empiezas de nuevo más tarde, los datos de este ordenador se fusionan de nuevo como nuevos: los borrados hechos en otros ordenadores mientras tanto no se aplican aquí.

## Línea de comandos

```sh
pergament import file.jwpub               # añadir a la biblioteca
pergament list                            # publicaciones importadas
pergament show nwsty 19:23 > psalm23.html  # un capítulo bíblico como HTML
pergament grep "living water" --bible     # buscar en las publicaciones importadas
pergament search X watchtower             # buscar en el catálogo
pergament download wp --lang X --issue 20260900   # descargar e importar
```

La biblioteca está en `~/.local/share/pergament`. Puedes cambiarla con `--library` o `PERGAMENT_LIBRARY`.

## Antes de usarlo

Pergament no está afiliado ni respaldado por los Testigos de Jehová ni por la Sociedad Watch Tower de Biblias y Tratados. "JW Library" es su marca registrada.

- **Solo tus propias publicaciones.** El repositorio no contiene ninguna.
- **Ingeniería limpia.** No se descompiló nada. El formato de archivo está documentado en [docs/FORMAT.md](docs/FORMAT.md).
- **Cifrado.** Pergament descifra el texto de los archivos `.jwpub`. Dependiendo de dónde vivas, compartir software que haga esto puede estar restringido.
- **Gratis, no comercial, sin telemetría.** Solo se conecta al catálogo público y a los servicios de descarga de jw.org, y solo cuando se lo pides.

## Contribuir

Las pull requests y las traducciones son bienvenidas. Consulta [CONTRIBUTING.md](CONTRIBUTING.md) y [docs/TRANSLATING.md](docs/TRANSLATING.md).

## Licencia

GPL-3.0-only, ver [LICENSE](LICENSE). Las fuentes están bajo la SIL Open Font License 1.1.

El proyecto no tiene permiso de los titulares de los derechos. Su uso se tolera como mucho, lo que puede cambiar en cualquier momento. Úsalo bajo tu propio riesgo: viene sin garantía y tú eres responsable de comprobar que tu uso es legal donde vives. Las únicas compilaciones oficiales son las de la página de releases de GitHub.