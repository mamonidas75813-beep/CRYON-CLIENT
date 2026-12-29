# CRYON CLIENT — complete source package (v0.11.24 + Tauri preview)

This archive contains the existing launcher source, assets, bundled Fabric preview mods, tests, partner-feed support, Electron and Tauri build workflows. It is not an EXE or a complete backup of your GitHub repository's history, releases, issues, Actions artifacts or secrets.

## Before deleting any repository

Recommended: keep the old repository, or rename/archive it. If you decide to delete it, first make a local Git mirror backup, separately download release assets, preserve the partner feed and record repository settings. Keep secrets private. Do not delete the separate CRYON-PARTNERS repository. Verify this ZIP opens and the old backup is usable.

## Fresh GitHub repository

1. Create an empty repository named Cryon-Client2 (or choose another name). Keep it private for initial tests; complete PUBLICATION_CHECKLIST.md before public distribution, including rights for the wallpaper, artwork and mod binaries. No signing certificate is bundled.
2. Extract this ZIP into a new local folder. Open the folder containing package.json, src, modules, .github and src-tauri. Type cmd into File Explorer's address bar and press Enter.
3. For a new empty Cryon-Client2 repo owned by mamonidas75813-beep:

```cmd
git init -b main
git add .
git commit -m "CRYON CLIENT full source with Tauri preview"
git remote add origin https://github.com/mamonidas75813-beep/Cryon-Client2.git
git push -u origin main
```

If you choose a different repository name, change the remote URL. If the repo is not empty, clone and commit normally; do not force-push. If Git asks for your name and email, configure your own Git author identity.

## Build the EXE

1. GitHub > Actions > CRYON CLIENT Windows (unsigned) > Run workflow > main.
2. Wait for the run to succeed. Open the run and download the artifact CRYON-CLIENT-Windows-UNSIGNED.
3. Extract the artifact ZIP. It contains the Windows setup EXE, a checksum file and actual installer size. The setup size target is below 50 MB but is not guaranteed. Test it on Windows; do not publish it as a stable update.
4. Alternatively, run Windows unsigned preview (no certificate) to build the existing Electron version (setup and portable EXEs).

## Partner feed

The separate CRYON-PARTNERS repository is still supported. Default GitHub Actions configuration points to the same owner and that repository on main. If needed, set PARTNER_REPOSITORY and PARTNER_BRANCH in Settings > Secrets and variables > Actions > Variables. Confirm the partner feed file exists at partner-feed/partners.json. Do not overwrite the live partner list.

## Preview limitations

Tauri uses Windows WebView2 and a bundled Node backend (no Chromium). Existing UI and assets are retained. The preview has its own local settings and Minecraft instance location. Microsoft sign-in, signed automatic updates, and autostart remain disabled; use the Electron build for those features. Actual Windows Tauri setup and Minecraft launch require end-to-end testing. Do not assume Windows signing or a free certificate is approved. Read TAURI_PREVIEW_SETUP.md, SIGNING_SETUP.md and PUBLICATION_CHECKLIST.md.
