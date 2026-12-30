# CRYON CLIENT 0.11.34

- Reopening the Windows launcher focuses its existing window. If the preferred localhost port is busy, the backend can use another available port. Browser storage such as local chat preferences is specific to the port. Profile files stay in the existing data folder.
- Startup uses cached or bundled releases while the online list refreshes. The partner list refreshes in the background.
- Built-in partner artwork loads locally. Publish changed remote art under a new filename. Version cards use local fallback artwork when online artwork is unavailable.
- Reduced idle skin redraws and re-encoded the silent winter wallpaper at 720p, 18 fps. Interrupted video requests are handled by the media server.
- Backend initialization errors can write a diagnostic to %APPDATA%\Cryon-Tauri-Preview\startup.log. Missing runtime files or early module failures can occur before logging starts.

Run the Windows publish workflow on main after pushing these changes. Test the installer on Windows. If a previous launcher cannot start, close it and install the new setup over it. Keep the existing data folder and updater keys.
