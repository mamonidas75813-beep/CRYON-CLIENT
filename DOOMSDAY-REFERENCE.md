# CRYONMC — Doomsday Reference Edition (v0.11.7)

This is a full Electron client redesign of the existing CRYON CLIENT, not a static mockup.
The original reference montages differ in placement, so the Play screen follows the character-left composition, Profiles and Accounts use the split list/editor, Partners uses a selected-server detail, Server Studio retains real local server management, and Mods & Packs follows the supplied full-size list/detail design. The global top search was removed; contextual catalog and server tools still use search.

The original launcher IPC, isolated profiles, Microsoft/offline accounts, Modrinth catalog, local server lifecycle, backups, networking, updates and performance settings remain. Profile Minecraft version and loader are read-only in the editor because changing the isolated instance identity would mix game files; create a new profile instead. The forest and character are original illustrations, not a live account skin. Partner and mod entries come from the existing configured feeds and actual catalog, not fabricated reference examples.

Transparent/default, dark and light appearance choices and accent selection are local per launcher. Glass blur and opacity are controlled by the existing appearance settings.

Windows x64: extract the entire Windows archive, then open the CRYON CLIENT executable. Keep all accompanying files. The archive is unsigned. Start the source using Node.js 22+ and npm install, then npm start. Source validation: npm run check; npm test. 
