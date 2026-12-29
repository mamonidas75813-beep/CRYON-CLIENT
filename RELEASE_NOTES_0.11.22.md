# Cryon Client 0.11.22 — Obsidian Edition (preview)
- Default premium black/charcoal glass with silver accents across launcher pages. Existing layout, animated wallpaper and Play progress remain. The old cyan accent automatically migrates to silver; neutral accent choices are available.
- Replaced all 42 bundled Fabric JARs with the supplied CryonHUD 0.4.3 and CryonMenu 0.2.3 crash-fix previews. Each game version's exact metadata, loader requirements and SHA-256 were verified.
- New Cryon profiles receive the correct matching JARs once. Existing Cryon profiles upgrade only byte-identical previous bundled JARs at launch, with backups outside the mods directory and disabled state preserved. Missing, renamed, custom and duplicate mods are not restored or overwritten.
- In-game mod UI is the supplied black theme, which still includes the supplied cyan logo/progress accents. Launcher theme changes do not rewrite mod bytecode.
- Supplied crash-fix static audit is included in mod-source-reference. A real Minecraft/Mixin launch, Windows runtime test and FPS benchmark are still required. SignPath approval and public release review remain pending.
