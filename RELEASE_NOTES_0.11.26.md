# CRYON CLIENT 0.11.26 | Windows preview

Apply Update over your v0.11.25 checkout or use Full Source. Keep your existing .git folder. Commit and run Windows Tauri preview (unsigned). Install over the existing version to retain settings.

- Create Profile installs the exact compatible Cryon HUD and Menu JARs for supported Fabric profiles, tries starter downloads, then runs EML setup for Minecraft, libraries, runtime and loader without starting a game. Java or the selected loader may require an internet connection. Download failures leave the saved profile available for a retry on Play.
- The engine now uses the same absolute root as the Mods and Open Folder actions. For Tauri, the default is %APPDATA%/Cryon-Tauri-Preview/instances/.<profile_slug> with mods and versions as siblings. Custom data directories take precedence.
- The previous engine may have used a different .<slug> folder immediately under %APPDATA%. Back up old worlds and manually copy wanted saves from that folder when Minecraft is closed. This update never deletes or merges that separate folder.
- Delete profile & worlds immediately deletes the selected verified instance including saves and screenshots. No second prompt. Back up worlds first. The launcher refuses to remove folders without matching ownership metadata.
- Settings > Advanced > Uninstall opens a custom Windows dialog in installed builds. The checkbox deletes registered, verified Cryon profiles, including worlds, before opening the installed Windows uninstaller. Cancelling the second wizard cannot restore deleted profiles. Leave it unchecked to retain profiles. Unverified folders, old external roots and server data are not targeted. The Windows Apps list still uses the standard installer wizard.
- Windows and live game downloads require testing. The bridge smoke test uses the real EML constructor with the network offline and verifies local mod installation, delete/recreate and restart. Existing Tauri preview limitations remain.
