# CRYON CLIENT Windows auto-update

## First release

1. Extract in the Cryon-Client checkout. Include the hidden .github folder. Use Windows with Node.js 24 and GitHub CLI (https://cli.github.com/). Check that you control mamonidas75813-beep/Cryon-Client.
2. Run SETUP-AUTOUPDATE.cmd once. Sign in to GitHub CLI as the owner when prompted. This creates a Tauri key pair in %USERPROFILE%\.cryon-signing and uploads the private key as the repository Actions secret TAURI_SIGNING_PRIVATE_KEY. Only the public key goes in the CRYON_UPDATER_PUBLIC_KEY variable. The local key is passwordless. Restrict access to this folder and make an encrypted offline backup. Never commit, share, or regenerate it. Existing clients trust this key.
3. Push the files to main. In GitHub Actions select **CRYON CLIENT - Publish auto-update** and Run workflow on main. The older unsigned preview workflow has no automatic updates. Keep the repository and releases public. Restrict changes to release workflows to maintainers you trust.
4. Install CRYON-CLIENT-Setup-0.11.33.exe from Releases once on each PC using the old build. Close the game first. Check Settings → Launcher Updates. Windows may show an unknown publisher warning. Tauri update signatures do not supply a Windows Authenticode certificate.
5. Test a later version on a second Windows installation. Check the installer, .exe.sig, SHA256SUMS.txt and latest.json exist in the latest release. Keep release assets and tags immutable.

## Every subsequent release

After editing the client, use a newer version, for example:

    node scripts/bump-launcher.mjs 0.11.34
    git add .
    git commit -m "CRYON CLIENT 0.11.34"
    git push origin main

Run **CRYON CLIENT - Publish auto-update** again. A normal push alone never deploys code. Do not overwrite an existing release. The updater checks the latest stable release on startup and hourly while running. It downloads and verifies the current Windows x64 setup. After at least 60 seconds, with the launcher unfocused and game, server, profile setup, Playit and backend tasks idle, it attempts an unattended update and restart. The Settings restart button is also available. A closed launcher checks again when opened.

The release job signs a version-bound installer. The update channel is separate from the partner list. If the signing key is lost, existing clients require a new manually installed build. Do not publish a different non-updater release as Latest on the same channel.
