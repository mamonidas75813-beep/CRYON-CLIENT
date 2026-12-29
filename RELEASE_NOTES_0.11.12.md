# CRYON CLIENT v0.11.12 — P2P chat and movable skins (test build)
- Chat under Partners, glass interface inspired by supplied CRYON mockup; no fabricated users.
- Create a local Cryon identity (no email/password), signed WebRTC connection codes, direct encrypted data channels.
- Exchange an invite/answer over a trusted separate channel; optional public STUN assists NAT traversal. No TURN or central signaling server. Direct connections may fail across restrictive networks. Public chat is a signed peer mesh, not a global directory. Private pending messages persist locally and are retried when connected. Re-pair after lost sessions or restart. No offline relay.
- Rotate player texture with drag or arrow keys; scroll to zoom; Walk/Idle and Reset view.
- Opt-in Enable in-game skin installs compatible CustomSkinLoader from Modrinth when needed, manages a username-specific local PNG and syncs enabled profiles on launch. No skin upload. Does not reinstall removed mods. Compatible modded profiles only; not tested in a running Minecraft instance.
- Previous animated background, transparent sidebar, profiles and existing launcher capabilities retained.
- Unsigned Windows x64 test build; no native Windows execution test.
- Keep chat codes private: network candidates may reveal IP addresses to peers. Do not treat local chat history as encrypted at rest.
