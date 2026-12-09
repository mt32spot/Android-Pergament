## Notes

- **Linux video/audio from disk**: Playlist media files dropped from disk are served as `asset://` URIs. The Nix package includes the GStreamer plugin by default. Other packages (deb, rpm, AppImage, flatpak, zip) include it when built with `cargo build --release --features gst-plugin -p pergament-app`.
- The in-app updater shows only changes below the `<!-- changes -->` marker.

<!-- changes -->

## [0.4.3] — 2026-12-09

- Reproducción in-app de vídeos docid ("Leer la Biblia").
- Lector inmersivo: oculta barra de navegación.
- Idioma movido del encabezado al menú ⋯.
- Publicación: solo botón de marcadores; resto al menú ⋯.
- Búsqueda: estado 'lista' cuando total==indexados && failed==0.
- Corregido error 'No such file' en enlaces externos (Android).
- Servidor de medios: 404 devuelve nombre pedido; url_decode UTF-8.