# CRYON CLIENT 0.11.35 — Tauri preview

For automatic updates use AUTOUPDATE.md and the Publish auto-update workflow. These instructions below are for the separate preview.
This complete source distribution includes CRYON-CLIENT v0.11.35 and the additive Tauri preview files. It does not replace the Electron launcher, stable build workflows, or update feed. No prebuilt EXE is included. For initial upload to a new repository use START_HERE_NEW_REPOSITORY.md.

## Build the Windows preview

Use the new repository instructions in START_HERE_NEW_REPOSITORY.md. In GitHub Actions run **CRYON CLIENT Windows (unsigned)**. After success download the CRYON-CLIENT-Windows-UNSIGNED artifact and extract it; it contains the setup EXE, SHA256SUMS.txt, and BUILD-SIZE.txt. GitHub artifacts are ZIPs by design.

Do not upload the preview as the stable updater release. The installer is unsigned and can show a Windows warning. No certificate is included.

## Architecture and limitations

The existing original Cryon renderer and Node Minecraft backend are staged into a Tauri 2 Windows desktop shell. The official Node executable is bundled, but Chromium/Electron is not. Windows uses Microsoft Edge WebView2 (the installer can download the runtime on demand). This is a hybrid migration, not a full Rust rewrite. The final installer size is measured in CI; sub-50 MB is a target, not a guarantee. Existing background video and mod assets remain included.

The preview has its own state and instance directory under %APPDATA%/Cryon-Tauri-Preview, separate from the existing Electron installation. Do not point it at your existing Electron instance folder. The launcher retains the current UI and feature code, but Windows rendering, actual Minecraft launches, downloads, skins, chat, server management and native dialogs still require real end-to-end testing. The window uses native Windows decorations.

Microsoft sign-in, signed auto-update, and auto-start are disabled in this preview. Use the stable Electron launcher for these functions. Do not migrate account secrets. The preview is not production-ready.

The backend listens only on 127.0.0.1 with a per-session token and origin verification; Tauri denies new windows and restricts navigation. Only one preview can use the fixed local port at a time. The Node dependency closure is derived from the original package-lock.json. Rust crates and Tauri CLI are resolved on CI; pin the resolved versions and check in Cargo.lock before a production release.

## Testing status

The local compatibility smoke test covers renderer asset serving, origin/token checks, offline account creation, profile creation, video ranges, and explicit Microsoft sign-in rejection. It does not test Windows installers or Minecraft/java downloads. The Windows workflow stages a clean backend, repeats the smoke test, and attempts the NSIS build. Test on Windows before distributing.

Local source syntax/selector checks: passed (89 JS files, 358 static IDs). Original launcher unit tests: 191/191 passed.
