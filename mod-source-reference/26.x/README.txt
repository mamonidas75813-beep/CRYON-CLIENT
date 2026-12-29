CRYON Minecraft 26.x — Fabric Compatibility Preview
===================================================
7 stable releases, 14 separate JARs: 26.1, 26.1.1, 26.1.2,
26.2, 26.3, 26.4, 26.4.1. Choose the one matching folder.
Install Java 25 and Fabric Loader 0.20.1 or newer. Copy either
or both JARs from that one folder into the profile mods folder.
No Cryon Client launcher or Fabric API dependency declared.
Do not mix versions or install duplicates. Vanilla, Forge,
NeoForge and Quilt are not included.

Based on CryonHUD 0.4.0 and CryonMenu 0.2.0.
Ported to Mojang's unobfuscated names and GUI extraction APIs,
with version-specific screen navigation, input, GUI pipeline
and HUD callbacks. Block Overlay retains the previous design
without white border or icon/text separator.

LIMITATIONS: This is a PREVIEW, not an in-game tested release.
Time Changer and Hitboxes are disabled. Extreme FPS does not
change the old removed Graphics Mode. Legacy input adapters
do not preserve double-click, mouse modifiers or key repeat.
Some optional reflection-based widgets, menu shortcut and UI
sound may require additional compatibility testing.
Native colored outline, zoom and HUD are ported, not runtime
tested. Java 25 Minecraft startup, Mixin application, rendering
and controls have not been tested in a live game.
Use a separate test profile and keep backups.

VALIDATION: each client JAR SHA-1 matched its official manifest.
For each mod: archive integrity, exact Fabric metadata, Mixin
class presence, static Minecraft member/type and target
selectors check, and ASM BasicVerifier on patched class methods.
No Minecraft binaries or full mappings are redistributed.
