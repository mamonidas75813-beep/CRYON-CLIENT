# Cryon Client 0.11.23 — Obsidian Edition preview
- Partner cards accept PNG/JPG/JPEG/GIF/WebP/MP4/WebM banners (20 MiB max).
- Video uses the entire card, loops automatically, stays muted and shows live text and Play; no added logo/photo overlay. Images and GIF use the existing layout.
- Existing partner list remains authoritative. Use a new filename when changing media to avoid old cached versions.
- Delete Profile now asks for permanent deletion of that exact isolated instance, including mods, saves, settings, caches, and first-install markers. Other profiles and accounts are not deleted. Last profile can be deleted.
- Recreating the same profile installs compatible starter mods fresh (Cryon bundled HUD/Menu and Fabric performance pack). Deleting a mod alone does not re-add it on launch.
- Old untracked folders and protected/shared/link paths are refused instead of deleting unrelated files. Old files outside the currently configured profile root are not removed.
- Existing 42 bundled Fabric JARs, Obsidian UI and release settings unchanged.
- Windows preview is unsigned; production signing and live Windows/game/codec checks are not claimed.
