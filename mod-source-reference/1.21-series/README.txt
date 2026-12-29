CRYON — Minecraft 1.21 series / Fabric client preview
===================================================
24 individual JARs (12 Minecraft releases x 2 mods).
Select only the folder matching your exact Minecraft release:
1.21, 1.21.1, 1.21.2, 1.21.3, 1.21.4, 1.21.5,
1.21.6, 1.21.7, 1.21.8, 1.21.9, 1.21.10, 1.21.11.

Installation: Select a matching Fabric Loader profile, Java 21.
Use Fabric Loader 0.18.0 or newer for 1.21.2+.
Copy the two JARs from that one folder into the profile's mods folder.
Remove older duplicate CryonHUD/CryonMenu files. Do not mix versions.
Both mods are independent of each other; vanilla, Forge, NeoForge and
Quilt are not provided. Fabric API is not declared as a dependency.

CryonHUD 0.4.0 and CryonMenu 0.2.0 retain the base mod identifiers.
Block Overlay card retains the border-free design with no icon/text divider.
Ports 1.21.2+ include adapters for changed render, texture, FOV, FPS
limit, time and armor APIs; the colored block outline uses the native
outline path rather than extra world geometry.
1.21.9+ uses the native Misc controls category, omits the removed hitbox
toggle and bridges new input events (mouse modifiers/double-click
information are not preserved in legacy handlers). 1.21.11 no longer
changes the obsolete Graphics Mode option in Extreme FPS.

Verification: archive integrity, exact version metadata and mapped
direct member references validated for all JARs; patched bytecode checked
with ASM BasicVerifier. No Minecraft client launch, rendering or Mixin
application test was performed. Treat as compatibility PREVIEW and test
in a separate profile before normal use. Save your config/world backups.
Port-source contains the adapter generator and baseline source for review.
