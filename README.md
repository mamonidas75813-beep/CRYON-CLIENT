# CRYON CLIENT 0.11.31 — Obsidian Edition

> Windows Tauri preview is unsigned. Microsoft sign-in and automatic updates are unavailable in this preview. See [Tauri setup](TAURI_PREVIEW_SETUP.md) and [publication checklist](PUBLICATION_CHECKLIST.md) before sharing. The feature list below also covers Electron.

An independent Windows x64 Minecraft Java launcher and local server manager. Original CRYON interface, with transparent panels and natural scenery. Not affiliated with Mojang, Microsoft, Skillora, or SignPath.

## Features
- Minecraft Java profiles, Microsoft and offline accounts, Modrinth discovery, performance settings.
- Cryon profile edition: 21 Fabric versions (1.20.5, 1.20.6, 1.21–1.21.11, 26.1, 26.1.1, 26.1.2, 26.2, 26.3, 26.4, 26.4.1) with matching CryonHUD 0.4.7 and CryonMenu 0.2.6 ESC pause menu previews.
- One-time compatible starter mods on first Play for Fabric profiles; Stop Game, session timer, live overall download percentage and left-to-right Play button progress fill, and collapsible log console.
- Offline account skin PNG storage (classic/slim), default Minecraft Steve, skin preview and optional CustomSkinLoader export.
- Official version artwork where available; unknown versions use original CRYON artwork.
- GitHub-managed public partner directory and local saved servers.
- Local server dashboard with server selection, create, start, stop, console, files and resource monitoring.
- Signed Windows installer update checks at startup and every hour while open; automatic download and idle restart only.

## Development
Use Node.js 22+ (CI uses 24), Git and Windows 10/11 x64 for packaging.
```
npm ci
npm run check
npm test
npm run check:partners
npm start
```
Never commit tokens, certificates, credentials, Minecraft files, or generated builds.
See [CONTRIBUTING](CONTRIBUTING.md), [security](SECURITY.md) and [privacy](PRIVACY.md).

## GitHub setup and release
Start with [GITHUB_SETUP.md](GITHUB_SETUP.md). The launcher repository and partner feed are independent. Before making this repository public or distributing binaries, complete [PUBLICATION_CHECKLIST.md](PUBLICATION_CHECKLIST.md). This is an unpublished staging kit retaining the existing supplied assets and preview JARs.

## Code signing policy
[Proposed policy](CODE_SIGNING_POLICY.md); free signing is not active until SignPath approves the project.

## Release
The portable preview is unsigned and does not auto-update. A signed NSIS installation is needed for verified updates. See [SIGNING_SETUP](SIGNING_SETUP.md), [FULL_UPDATE_SETUP](FULL_UPDATE_SETUP.md) and [PARTNER_SETUP](PARTNER_SETUP.md).
SignPath enrollment and certificate approval are not included or guaranteed. The owner must apply and configure their account first.
Code is MIT licensed; third-party assets and dependencies are excluded from that grant. See [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md). Review asset redistribution rights before publishing.

### Animated wallpaper (0.11.10)
Open **Settings → Appearance → Animated background** to turn animation on/off, choose a local MP4/WebM (up to 200 MB), or restore **CRYON Winter Fox**. The launcher always mutes video and pauses playback during Minecraft launch/gameplay and while hidden. Settings are remembered locally. See [release notes](RELEASE_NOTES_0.11.10.md) for details and wallpaper redistribution considerations.

## Tauri Windows preview
This complete source distribution also includes the separate Tauri 2 hybrid preview. Read [START_HERE_NEW_REPOSITORY.md](START_HERE_NEW_REPOSITORY.md) and [TAURI_PREVIEW_SETUP.md](TAURI_PREVIEW_SETUP.md). The normal Electron launcher remains unchanged.
"# Cryon-Client" 
