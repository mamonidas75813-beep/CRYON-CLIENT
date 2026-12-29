# CRYON CLIENT 0.11.24 · Windows preview

Extract the update over your existing Cryon-Client2 checkout, beside package.json. Keep your .git directory. Alternatively the full source archive can be used as a clean checkout. Do not copy generated node_modules, target or src-tauri/resources directories.

Run git status, review the new and changed files, commit and push to main. Run Windows Tauri preview (unsigned) from GitHub Actions and extract the artifact. Close the old launcher before installing. No repository reset is required.

The splash bar is a startup animation that finishes when the backend responds. Windows uses the new C icon. Installer identity and Tauri data path are preserved for upgrades. Windows may cache old shortcut icons.

Without a saved custom profile or installed starter version, startup opens Create Profile. Create a supported profile to continue to Play. The launcher saves the profile before downloading startup mods. Profile detection uses the same Windows user and the launcher's existing data location. Keep %APPDATA%/Cryon-Tauri-Preview when reinstalling. A new per-profile metadata file also supports recovery from the configured instance directory if the profile list is lost. This does not import arbitrary third-party launchers or alternate Windows accounts.

Play checks pending/failed Fabric downloads and displays results in Console. Downloads use Modrinth metadata and hash verification. Unsupported versions are skipped. Installed projects that are later removed stay removed. Bundled Cryon copies track each file starting with this version. Old bundled timestamp-only records cannot distinguish a failed copy from manual deletion and are preserved. Check Mods if a legacy bundled JAR is missing. Network errors are reported and Minecraft can continue without optional mods. Use only compatible builds. No arbitrary downloads from Minecraft log text.

The Tauri preview still uses the existing Node backend. Microsoft login, autostart and signed updates remain disabled. Windows installer and live Minecraft testing are still needed.
