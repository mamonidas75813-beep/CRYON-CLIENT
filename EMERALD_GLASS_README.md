# CRYONMC Emerald Glass redesign
Built on the supplied CRYON CLIENT v0.11.7 source. The launcher keeps the original Electron/EML backend and version/update configuration.

## Run on Windows
Extract the full ZIP; open Command Prompt in the CRYON-CLIENT folder.
Install Node.js 22+ (64-bit), then:
```bat
npm install
npm start
```
For installer/portable builds run `build.bat` (the existing Windows release workflow).
If npm 11 asks to authorize dependency install scripts, allow Electron's install script so its runtime can download; review any other scripts before approval. An internet connection is needed for dependencies, Microsoft login, Minecraft manifests/downloads and Modrinth.

## What's changed
- Original cinematic voxel forest and character artwork is bundled locally; this is not a screenshot-based fake launcher. The character is a decorative mascot, not the signed-in Minecraft skin.
- All eight categories have consistent transparent emerald glass navigation, panels and controls.
- The top bar has no global search. Profile/account/partner list search fields are hidden; Modrinth keeps a functional, contextual search inside Browse, and server plugin/mod search remains inside the relevant management tools.
- Active profile editor supports renaming and RAM allocation through existing validated IPC. Version/loader remain read-only intentionally, because their identity determines the isolated instance directory.
- Settings now have functional section tabs, panel opacity and frosted blur controls. Appearance is persisted locally in the renderer.
- Existing Minecraft launch, sign-in, profile data, server management, updater and mod installation handlers are retained.

## Validation
Renderer JS syntax and static ID checks, plus 15 UI regression tests, passed. The actual renderer was also smoke-tested in Chromium with mocked IPC at 1440×900: all eight navigation categories opened, profile rename/save and Settings tabs worked, no page exceptions, and no horizontal overflow. Mock data was used solely for the test, not bundled into the application. A full test run passed 135/136; the existing host resource test fails in the restricted Linux workspace because Node's networkInterfaces() is denied (uv_interface_addresses). Actual Windows launch, Microsoft sign-in and Minecraft game downloads require testing on a Windows PC. No verified installer is included in this source package.
