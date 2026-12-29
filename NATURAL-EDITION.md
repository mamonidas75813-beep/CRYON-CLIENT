# CRYON CLIENT 0.11.7 — Natural Edition
Standalone visual refresh based on the approved original Natural Edition concept screens.
- Natural artwork and slate/mint glass interface; eight primary categories and no global toolbar search.
- The home profile strip, profile editor, account management, partners, mod catalog, server manager, appearance and performance pages use existing launcher state and IPC.
- Catalog search is local to Mods & Packs; install resolves the compatible version for the current profile.
- Server CPU/RAM history uses actual sampled host resource data when available.
- Quality preset and safe vanilla graphics settings are supported. Mod-dependent options are explicitly unavailable rather than simulating an installation.
- The character and landscapes are newly generated artwork; live data and screen size may differ from concept images.
## Windows
Extract the entire Windows ZIP and run CRYON CLIENT.exe. This is an unsigned Windows x64 portable-directory build; keep its supporting files together. Existing user data use the existing app data location. Back up profiles before replacing older builds.
## Source
Run npm ci and npm run check, npm test, then use build-portable.bat or the supplied electron-builder config.
