## Notes

- **Linux video/audio from disk**: Playlist media files dropped from disk are served as `asset://` URIs. The Nix package includes the GStreamer plugin by default. Other packages (deb, rpm, AppImage, flatpak, zip) include it when built with `cargo build --release --features gst-plugin -p pergament-app`.
- The in-app updater shows only changes below the `<!-- changes -->` marker.

<!-- changes -->

## [0.4.3] — 2026-12-09

- In-app playback of docid videos ("Read the Bible").
- Immersive reader: hides navigation bar.
- Language selector moved from header to the ellipsis menu.
- Publication screen: only Bookmarks button; rest in ellipsis menu.
- Search: "ready" status when total==indexed && failed==0.
- Fixed "No such file" error on external links (Android).
- Media server: 404 returns requested name; url_decode UTF-8.