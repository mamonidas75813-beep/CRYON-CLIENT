CRYON CLIENT — Cryon Pause Menu + HUD Visibility + FPS Unlimited + Silent startup
========================================
CryonHUD 0.4.7 / CryonMenu 0.2.6 / Fabric
21 Minecraft release versions, 42 individually versioned JARs.

Available versions:
1.20.5, 1.20.6
1.21, 1.21.1, 1.21.2, 1.21.3, 1.21.4, 1.21.5, 1.21.6,
1.21.7, 1.21.8, 1.21.9, 1.21.10, 1.21.11
26.1, 26.1.1, 26.1.2, 26.2, 26.3, 26.4, 26.4.1

INSTALL:
Install the Fabric profile for the exact game version. Use Java 21
for 1.20.5 through 1.21.11, Java 25 for 26.x.
Remove any earlier CryonHUD/CryonMenu JARs from that profile's mods
folder. Copy the two JARs from its matching Fabric/version folder.
Both modules remain independently installable. CryonMenu owns the
startup splash. CryonHUD owns the FPS update. This is a single ZIP,
not one universal JAR. Forge, NeoForge, Quilt, 1.8.9, 1.18.x and
other not-previously-built versions are not included.

ESC / PAUSE MENU UPDATE:
Cryon-branded pause menu reuses Minecraft's native PauseScreen.
The game world remains visible behind the translucent native in-world
background (existing Cryon blur suppression remains). Native full
pause menus receive centered Cryon capsule buttons for ordinary
primary actions, an additional Cryon Settings button if HUD is
installed, and grouped secondary native controls. The original
Cryon logo and wordmark are drawn in the upper-left.
Return to Game, Options, LAN/World Options and Save and Quit /
Disconnect use the original native actions. Specialized reporting,
friends and other native controls remain native so no required
game/server controls are removed. Screen size may trigger a compact
two-column layout or a native fallback. Native non-menu focus-loss
pause screen is not changed.
Minecraft itself continues to pause a private integrated singleplayer
world when its pause screen is open. Multiplayer and LAN-published
worlds keep running. Cryon Workspace and HUD editor inherit their
parent's pause behavior, so entering them from the pause screen
maintains singleplayer pause. No simulation or server changes.
The pause layout uses version-verified reflective access. An
unavailable or incompatible layout falls back to native controls.
This is Cryon's own design, not the FastClient interface.

CURRENT PAUSE VALIDATION:
21 native pause init/render targets, button fields, native actions,
screen setters and brand APIs verified against exact official
client bytecode. 540 layout and fallback assertions passed.
21 post-patch class graph audits returned zero findings.
42 JAR CRC, dependency metadata and changed-file allowlists passed.
No live Minecraft game launch, Mixin integration test or visual
gameplay screenshot was performed in this environment.
Previous FPS and HUD visibility changes remain.

HUD VISIBILITY UPDATE:
Potion effects show only while at least one active effect exists.
Armor shows only when at least one existing tracked equipment item
is non-empty. When empty, neither text nor black background is drawn.
HUD editor preview remains available for both panels.
Keystrokes use individual translucent black rounded tiles, no outer
black panel, and a lighter color for pressed buttons. W/A/S/D,
LMB/RMB and a full-width Space (dash) tile are shown. Space reflects
the native Jump binding, including rebinding. The original text style
and HUD placement are retained. The fixed tile alpha is intentional.
The previous visibility release changed only HUD; this pause release updates both mods.

PREVIOUS HUD VALIDATION:
21 updated HudDraw classes passed ASM BasicVerifier.
9 empty/preview visibility logic assertions passed.
42 JAR CRC and exact-version metadata checks passed.
Only HudDraw, the new visibility helper and HUD version metadata
changed in each HUD JAR. All 21 menu JARs are byte-identical.
No live Minecraft run or visual gameplay verification was performed.
Space uses the established intermediary/named Jump binding field
for the two game namespaces; full runtime dependency validation
was not rerun for this incremental HUD patch.

FPS:
CryonHUD automatically sets native Max Framerate to Unlimited and
VSync to OFF when game loading finishes, applies the native frame
limiter setting, and saves options. No Extreme FPS toggle is required.
For focused windows with Unlimited selected, native menu and world
frame caps of 60 or above are replaced with the verified game
unlimited sentinel (260). This is not an actual 260 FPS cap.
A lower user-selected FPS limit during a session is honored; the
next launch reapplies Unlimited. Native AFK/idle caps below 60,
minimized limits where exposed, and optional unfocused caps remain.
Extreme FPS remains a separate reversible graphics profile; Restore
can restore earlier settings until the next launch.
No fake FPS counter, OS or graphics driver changes. Actual rendering
speed depends on hardware, workload, refresh synchronization and
third-party mod/driver limits. No FPS increase is guaranteed.

LOADING:
Original Cryon logo and CRYON CLIENT wordmark on pure black (#000000) with
cyan real progress indication. Native Minecraft resource-loading
lifecycle, completion, error handling and fades are preserved.
The native startup texture is replaced in the loader, not by
editing Minecraft's JAR. Loading-Logo-Preview.png is the logo
artwork, not a game screenshot.

BLACK UI:
Black/charcoal HUD workspace, editor, cards, module backgrounds,
compass preview, key display and HUD home. White/gray text and
cyan accents retained; FPS semantic colors are unmodified.
Old default navy widget background migrates to black on load;
other custom colors, opacity and positions remain unchanged.
Prior block overlay border/separator removal is retained.

STARTUP UPDATE:
CryonMenu prepares the native onboarding options when game loading
finishes, before Minecraft builds its startup screens. Narrator is OFF,
Music volume is 0%, and the accessibility welcome flag is cleared;
Minecraft saves these options. Other audio categories are untouched.
Cryon custom menu is selected in memory for this launch; the vanilla
menu switch still works during the session. Native account warnings,
connections, demo behavior and resource-loading flow are retained.

26.4.x CONFIRMED CRASH FIX:
CryonTitleScreen.setDropdown used the protected AbstractWidget.visible
field, producing IllegalAccessError on 26.4.1 after Continue. Both
visibility writes now invoke the public setVisible(boolean) API.
Earlier 26.x versions retain their valid public field access.
This release updates HUD FPS hooks; menu crash fix is retained.
Menu version bumped for a matched pair (no new menu logic).

PREVIOUS CRASH FIX:
1.21.11: MenuIconButton, PillButton and DropdownItem now use the
new abstract button content renderer rather than overriding a final
method. 1.21.9 through 1.21.11 and 26.x: HUD modifier keys call the
current Minecraft instance. 26.x: corrected panorama method names;
26.3 onward fixes keyboard enum; 26.4.x fixes GUI render signatures.
No third-party mod, driver, Windows setting or authentication is changed.
The log also shows Realms/authentication 401 errors (separate account issue),
optional Mixin compatibility warnings and an AMD Sodium workaround.

PREVIOUS FPS UPDATE VALIDATION:
All 21 updated HUD startup and frame limiter targets and public calls
were verified against exact official client bytecode. The native
260 unlimited scheduler threshold was checked on all 21 versions.
14 FPS behavior assertions passed. Modified/generated classes pass
ASM BasicVerifier. All 42 JAR archives and version metadata checked.
All 21 post-patch class graph audits passed with zero findings,
including method/field/access checks and 26.x known-type dataflow.
Prior silent onboarding and dropdown fixes, HUD migration, black UI,
and splash assets are retained. No live game launch, live Mixin test
or measured FPS benchmark was performed in this environment.
Prior 26.x Time Changer/Hitboxes limits and old Graphics Mode
removal remain, as do prior ports' input/reflection limitations.
Incremental source files are included. Original prior base package,
exact Minecraft client/mapping dependencies and ASM are needed to rebuild.
