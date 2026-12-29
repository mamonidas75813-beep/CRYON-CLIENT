# CRYON CLIENT v0.11.10 — Animated Background

- Bundled CRYON Winter Fox animated wallpaper (1080p, 24 fps, VP9/WebM with its audio track removed).
- Settings → Appearance → Animated background: enable/disable, choose a local MP4/WebM, restore the bundled video.
- Preferences persist locally; custom files up to 200 MB are copied into launcher data.
- One muted, looping video layer behind all pages. Pauses while Minecraft is preparing/running or the launcher is hidden; resumes after game exit. Static background fallback if playback fails.
- Local media is served through a restricted Electron protocol with byte-range support; the renderer cannot request arbitrary local files.
- Existing profiles, accounts, mods and servers remain unchanged.

The Windows test ZIP is an unsigned unpacked build, not the signed installer. Existing background effects and theme selection remain. MP4/WebM decoding depends on the video codec and Electron support.

The bundled video is the user-supplied `minecraft-christmas-fox-wallsflow-com.mp4`, transcoded for playback. The official CRYON label denotes the bundled launcher choice, not ownership of its artwork. Confirm redistribution permission from the rights holder before public GitHub releases.
