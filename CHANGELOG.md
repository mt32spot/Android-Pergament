## [0.4.2] — 2026-12-08 — Importación, compartir, optimización y video offline

### Añadido
- **Importación de `.jwpub` y backups `.jwlibrary`:** `resolve_import_path` en `src-tauri/src/lib.rs` copia URIs `content://` a un archivo temporal usando `tauri-plugin-fs`. El mismo fix se aplicó a `restore_backup` y `merge_backup`.
- **Soporte compartir archivos desde otras apps:** intent filters VIEW/SEND en `AndroidManifest.xml`, `MainActivity.kt` escribe `pending_open.txt`, comando Rust `take_pending_open_file`, consumo en `ui/src/app.tsx` (montaje + focus + polling 2s) y API en `ui/src/lib/api.ts`.
- **Servidor HTTP loopback para video offline:** Nuevo comando `media_server_url` en `src-tauri/src/lib.rs` que sirve archivos de media con MIME types correctos y soporte de rangos (range requests) sobre `http://127.0.0.1`. Reemplaza el enfoque de blob URLs que era bloqueado por el WebView de Android.
- **Lazy loading de vistas secundarias** en `ui/src/main.tsx` con `manualChunks` en `vite.config.ts`. Chunk principal reducido de ~914 KB a ~95 KB.
- **Extracción de `usePublication`** a `ui/src/use-publication.ts` para evitar ineffective dynamic import.

### Cambiado
- **Alineación con upstream 1.10.1:** bump `cookie` 0.18.2→0.18.3, versiones en Cargo.toml/package.json/tauri.conf.json, copia de AGENTS.md, CLAUDE.md, docs/CONTEXT.md, map/, scripts/.
- **Reproducción offline de video:** Cambio de `asset://` (no confiable en Android) a URLs HTTP loopback. `localItem` en `ui/src/lib/recording.ts` y `playerItemOf` en `ui/src/lib/playlist.ts` usan `mediaFileUrl` en lugar de `fileBlobUrl`.
- **Reproductor de video:** Se agregó `crossOrigin="anonymous"` y se cambió de atributo `src` a elemento `<source>` con `type="video/mp4"` explícito.

### Bugs conocidos
- **Reproducción offline de video aún falla:** El WebView de Android bloquea la reproducción con "Media load rejected by URL safety check" o "The element has no supported sources". Causa probable: incompatibilidad de codec (H.264 High Profile o HEVC no soportados por WebView) o restricciones de seguridad adicionales del WebView. Pendiente: configurar WebView nativo o usar reproductor nativo de Android (ExoPlayer).
- **Tab "Descargadas" no se selecciona correctamente** via UI automation (posible problema con el estado controlado de Radix Tabs).
- **Memory leaks de blob URLs:** Las URLs de blob no se revocan (pendiente de implementar revocación).

### Pendientes
- Configurar WebView nativo en `MainActivity.kt` para permitir reproducción de media sin gesto del usuario.
- Considerar usar ExoPlayer como reproductor nativo de Android.
- Verificar codec de los archivos MP4 descargados (H.264 Baseline/Main Profile recomendado).

---
# Changelog — Pergament para Android

Registro de cambios del port de **Pergament** (lector de publicaciones `.jwpub`, Tauri 2 + Rust) a **Android**.
Formato inspirado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado semántico adaptado a las builds internas.

- **Base:** fork de `pergament-project/pergament` (licencia GPL-3.0-only).
- **Dispositivo de referencia:** Samsung Galaxy S23 (SM-S911B), Android 14 (API 34), target SDK 37.
- **Alcance:** eliminar todo rastro de la app de escritorio y adaptar la interfaz y el comportamiento a un uso táctil real.

---

## [0.4.0] — 2026-12-07 — Revisión, optimizaciones y builds por ABI

### Añadido
- **Detección de plataforma centralizada** en `ui/src/lib/platform.ts`, que exporta `isAndroid`. Se usa en `ui/src/app.tsx` y en Ajustes → Biblioteca y datos, sustituyendo comprobaciones con expresiones regulares dispersas.
- **Hook `useNoteWriter(id)`** en `ui/src/components/notes.tsx`, que encapsula el estado del editor y el guardado de una nota. Compartido por el editor inline y por la pantalla completa, eliminando duplicación de lógica.
- **`readSelection()` compartido** en `ui/src/views/reader.tsx`, reutilizado por el listener de `selectionchange` y por `onArticleMouseUp`.
- **Variable CSS `--nav-h: 4.25rem`** en `ui/src/styles.css`, compartida entre la barra de navegación inferior y el `bottom` de la barra de resaltado, para que ambas queden alineadas.
- **Empaquetado por ABI:** builds debug separadas con `--split-per-abi` para `arm` (32 bits) y `arm64` (64 bits).

### Cambiado
- **`showInWindow` unificado** en `ui/src/app.tsx`: se eliminó la rama duplicada de Android y se centralizó la decisión de abrir la nota en la página o en pantalla completa.
- **Listener de selección más robusto:** el evento `selectionchange` ya no depende del estado de división de la vista y resuelve el artículo en el momento del evento, evitando perder selecciones al cambiar de contexto.
- **`ui/src/views/settings/data.tsx`** usa `isAndroid` en lugar de una comprobación inline.
- **`NoteScreen`** usa `focus={false}` para que la nota a pantalla completa se muestre entera al abrirse, sin desplazar el foco al final del texto.
- **Accesibilidad:** `NoteScreen` declara `aria-modal="true"`.

### Eliminado
- **Código muerto de Android** en `ui/src/views/note-window.tsx`: se retiraron el guard de `resize` y el manejador de botón Atrás que ya no aplicaban.
- **Artefactos de build** del árbol de trabajo (`target/`, `dist/`, `ui/dist/` y las salidas de Gradle), conservando las personalizaciones nativas de `src-tauri/gen/android` y los APKs finales.

### Verificación
- `tsc --noEmit` sin errores.
- `vite build` correcto.
- Script de i18n: 544/544 claves presentes en español.
- Instalado y probado en el Galaxy S23; nota a pantalla completa verificada por CDP (viewport 338 × 710 px, con título, enlace bíblico, pestañas Escribir/Vista previa, Copiar, Cancelar y Guardar visibles).

---

## [0.3.0] — 2026-12-07 — Pantalla de notas, navegación inferior y tema Android

### Añadido
- **Pantalla de nota completa (`NoteScreen`)** dentro del mismo WebView: cabecera con Atrás y título, `NoteForm` a pantalla completa, acciones Guardar/Borrar/Copiar e interceptor del botón Atrás que pregunta antes de descartar cambios.
- **Estado `noteFull`** en el contexto de `ui/src/app.tsx`, que permite abrir una nota en pantalla completa o incrustada en la página.
- **Opción de interfaz** en Ajustes → Interfaz: «Abrir notas: En la página / En su propia pantalla», persistida en `noteOpen`.
- **Tema Android día/noche:** `windowBackground`, `statusBarColor` y `navigationBarColor` a `#f1f1f2` (día) y `#16161a` (noche), con edge-to-edge forzado por target SDK 37.

### Cambiado
- **Barra inferior de 5 destinos** (Inicio, Biblia, Biblioteca, Reuniones, Personal), más cómoda: `min-h-[var(--nav-h)]` (4.25 rem), iconos de 25 px, texto `text-xs` y `gap-1`.
- **Menú de acciones** movido del tab «Más» al icono ☰ (`Menu`) de la cabecera, junto al selector de idioma.
- **«En su propia pantalla»** pasa a ser una pantalla completa dentro de la misma app. En Android no existe una segunda ventana fiable: `NoteActivity` nunca llegaba a mostrarse, por lo que se descartó Activity/Activity Embedding.

### Eliminado
- **Tab «Más»** y su `ActionSheet` de la barra inferior.
- **Restos del intento de segunda ventana nativa:** `NoteActivity.kt`, `SplitInitializer.kt`, `res/xml/main_split_config.xml`, las dependencias `androidx.window` y `androidx.startup`, y la llamada `activity_name("NoteActivity")` en `lib.rs`.
- **Ramas de Android** en `open_note_window` dentro de `src-tauri/src/lib.rs`.

### Verificación
- Instalado en el S23: Inicio y capítulos cargan, barra inferior con 5 destinos grandes y sin «Más», ☰ junto al idioma, franja de estado oscura.
- Ajustes → Interfaz muestra las dos opciones de apertura de notas con la segunda seleccionable.

---

## [0.2.0] — 2026-12-06 — Interacción táctil y barra de resaltado

### Añadido
- **Barra de resaltado inferior nativa:** seis colores, además de Nota, Eliminar y Cerrar. Aparece al seleccionar texto mediante un listener de `selectionchange` con debounce de 250 ms.
- **Editor de nota inline** en la hoja «Mis notas», visible por encima del teclado.
- **Manejo del botón Atrás** de Android mediante `ui/src/lib/back.ts`.
- **MainActivity** de Android con `adjustResize` y provider de ficheros.

### Corregido
- **Layout del lector** con `min-h-0` para evitar desbordes y permitir el desplazamiento correcto en pantallas pequeñas.
- **Teclado:** `adjustResize` garantiza que el editor y la barra de resaltado queden por encima del teclado virtual.
- **Toques:** `touch-action: manipulation` y `transform-gpu` para reducir retardo y artefactos de repintado.
- **Guardado de notas** verificado en el dispositivo.

### Notas
- La pulsación larga (`adb shell input swipe X Y X Y 1000`) selecciona texto correctamente, salvo cuando el dedo cae sobre un resaltado ya guardado, que no inicia una nueva selección.

---

## [0.1.0] — 2026-12-06 — Port inicial a Android (arm64)

### Añadido
- **Compilación nativa para Android** dirigida a `aarch64-linux-android` (arm64-v8a), probada en un Samsung Galaxy S23.
- **Punto de entrada móvil** de Tauri 2 (`mobile_entry_point`) y directorio de datos específico de Android (`android_root`).
- **Interfaz móvil:** barra de navegación inferior, diseño compacto del lector y Ajustes movidos al menú de desbordamiento.
- **README bilingüe** enfocado en Android (`README.md` en inglés y `README.es.md` en español) con instrucciones de compilación del APK.

### Cambiado
- **`Cargo.toml` (raíz y `src-tauri`)**: `crate-type` a `staticlib`/`cdylib`, `mobile_entry_point` habilitado y SQLite empaquetado.
- **`src-tauri/src/lib.rs`**: raíz de datos Android, `mobile_entry_point` y guardas `cfg(desktop)` para pantalla completa y desminimizar.
- **`ui/src/main.tsx`**: `MobileNav` como barra inferior; el riel lateral se oculta en móvil.
- **`ui/src/app.tsx`**: referencias a la segunda pantalla eliminadas; se conservan `showImage`/`closeImage`.
- **`ui/src/lib/api.ts`**: retirados `openDisplay`/`closeDisplay`.
- **`ui/src/lib/settings.ts`**: retirados `loadSecondDisplay`/`saveSecondDisplay`.
- **`ui/src/components/player-host.tsx`**: limpieza de referencias a mirror/sendState.
- **`ui/src/styles.css`**: bloque de comodidad móvil.
- **`ui/src/views/home.tsx`, `settings/data.tsx`, `settings/interface.tsx`**: ajustes para móvil.
- **`src-tauri/tauri.conf.json` y `src-tauri/capabilities/main.json`**: adaptados al objetivo Android.

### Eliminado
- **Función de segunda pantalla completa** (UI, backend Rust, ajustes y tests): `ui/src/views/display.tsx`, `ui/src/lib/display.ts` y `ui/src/lib/display.test.ts`.
- **Paleta de comandos de escritorio** (`Ctrl+K`) y su test.
- **Empaquetado y CI de escritorio:** `flake.nix`, `flake.lock`, `.envrc`, `packaging/apt/*`, `packaging/flatpak/*`, `scripts/release.sh`, `scripts/release-notes.sh`, `scripts/package*.sh`, `scripts/install.sh` y afines, `.github/workflows/release.yml`, `src-tauri/desktop.template` y `src-tauri/io.github.v3rm1n.pergament.metainfo.xml`.
- **Referencias a artefactos de empaquetado de escritorio** en la documentación.

---

## Decisiones de arquitectura

- **Una sola ventana.** En Android no hay una segunda ventana fiable; la nota «en su propia pantalla» se implementa como pantalla completa dentro del mismo WebView, no como Activity ni Activity Embedding.
- **Navegación inferior de 5 destinos.** Se eliminó «Más» para reducir la profundidad de navegación y se trasladaron sus acciones al menú ☰ de la cabecera.
- **Detección de plataforma única.** `isAndroid` evita dispersar comprobaciones y facilita futuros ports.
- **Formulario de nota único.** `NoteForm` + `useNoteWriter` se comparten entre el modo inline y el modo pantalla completa, de modo que el guardado se comporta igual en ambos.
- **Tema nativo alineado con la web.** Los colores de `windowBackground` y de las barras del sistema coinciden con el fondo de la app para evitar franjas visibles en edge-to-edge.
- **Builds por ABI.** `--split-per-abi` reduce el tamaño de cada APK y permite distribuir 32 y 64 bits por separado.

---

## Matriz de builds

| ABI | Arquitectura | APK | Tamaño aprox. |
| --- | --- | --- | --- |
| `arm` | 32 bits (armv7) | `builds/app-arm-32bit-debug.apk` | ~47 MB |
| `arm64` | 64 bits (aarch64) | `builds/app-arm64-64bit-debug.apk` | ~63 MB |

Comando de compilación (entorno Windows, Git Bash):

```sh
export ANDROID_HOME="$LOCALAPPDATA/Android/Sdk"
export NDK_HOME="$ANDROID_HOME/ndk/27.3.13750724"
export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.21.10002-hotspot"
export CARGO_PROFILE_DEV_DEBUG=0   # evita el error de paginación con poca RAM
export CARGO_BUILD_JOBS=2
./node_modules/.bin/tauri android build --apk --debug --target aarch64 armv7 --split-per-abi --ci
```

Instalación en el dispositivo:

```sh
adb install -r builds/app-arm64-64bit-debug.apk
```

---

## Estado de verificación

- `tsc --noEmit`: sin errores.
- `vite build`: correcto.
- Traducciones: 544/544 claves en español.
- Instalación y arranque en Samsung Galaxy S23 (SM-S911B, Android 14).
- Verificado por CDP: la pantalla de nota completa ocupa todo el viewport y muestra todos sus controles.

## Pendientes conocidos

- **Importación `.jwpub` por SAF:** el selector devuelve `content://` y `import_files` espera una ruta de fichero; falta convertir el URI en ruta temporal.
- **Push a GitHub:** el remoto `origin` apunta a `pergament-project/pergament`; el fork es `mt32spot/pergament`. Falta configurar identidad y credenciales.
- **Tests unitarios:** `vitest` no arranca en este entorno por la versión de `jsdom`.
- **Memoria:** con ~1 GB libre, compilar sin `CARGO_PROFILE_DEV_DEBUG=0` provoca errores de paginación (os error 1455).
- **Conexión ADB:** el enlace inalámbrico del dispositivo se pierde con frecuencia; hay que reactivar la depuración para reinstalar.

---

## Licencia

GPL-3.0-only, heredada de `pergament-project/pergament`. Las fuentes están bajo la SIL Open Font License 1.1.
