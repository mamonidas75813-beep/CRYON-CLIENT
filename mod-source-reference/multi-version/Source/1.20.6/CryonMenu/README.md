# Cryon Menu 0.2.0 — standalone preview, Fabric 1.20.6

A standalone client-side first-phase title menu for the Cryon project. It is not the HUD module and does not replace the earlier CryonHUD jar.

## Install

1. Use Minecraft Java Edition **1.20.6**, Fabric Loader **0.16.10 or newer** and Java **21**.
2. No Fabric API is required.
3. Copy CryonMenu-1.20.6-Fabric-0.2.0.jar into the profile's mods folder.
4. Launch Minecraft. If other title-menu replacement mods conflict, remove those mods from this testing profile.

## Menu

- Native Minecraft animated panorama: calls the game's Screen.renderPanoramaBackground rather than bundling any game textures. The running version/resource pack controls the panorama.
- Centered translucent black buttons with smooth full-height capsule ends, white icon textures and original Cryon text branding. No colored button borders.
- Singleplayer goes to the native world list; Multiplayer follows the native warning preference and multiplayer availability. Realms and Skin options go to native screens.
- Top-left switch icon toggles the real vanilla TitleScreen. The vanilla title has a matching Cryon switch icon to return.
- Top-right HUD icon and Right Shift on the title screen open the HUD placeholder screen for the next development phase. Gear opens official Minecraft options. Three-dot menu opens Minecraft Realms and native Resource Packs, with the same apply callback as vanilla Options. Current session name and skin head are displayed where space allows; native default skin is shown when profile skin is unavailable. No login/session changes. Skin options remains a separate functional button.
- The custom title and included screens render the native panorama exactly once, with no Screen background blur pass. When Cryon mode is selected, the vanilla GUI blur hook is suppressed without changing the player's graphics preferences. Switching to vanilla restores normal GUI blur behavior. Native panorama filtering and textures remain unchanged.
- Quit schedules Minecraft shutdown. Menu preference persists across restart.
- Demo mode remains vanilla.

## Recovery

Close Minecraft and delete config/cryonmenu.properties to restore the default custom title menu. Removing the mod restores the original menu. No worlds are changed by the menu.

## Build

With Java 21 and Gradle 8.10.2: gradle clean build. On Windows use BUILD-WINDOWS.bat. This downloads official build dependencies if not cached.

## Scope/limitations

Only Minecraft 1.20.6 Fabric is supported by this binary. Other versions need separately compiled compatibility builds; no universal cross-version binary is claimed. The mod has no new HUD modules, cosmetics, account switching, store, server discovery, or replaced world-list design. No gameplay changes or copied FastClient UI/branding/assets. Resource packs can change Minecraft's panorama.

## Icon assets

The user-supplied settings gear was converted to white with identical alpha (verified pixel-for-pixel). Other icons are rasterized white versions of the existing GNOME Adwaita icon theme. Original sources are in icon-sources; license notices are in META-INF/cryonmenu-licenses.

## 0.1.3 branding and resize improvements

- The centered title now uses the smaller white CRYON CLIENT wordmark with the user-provided white/cyan C mark to its left. The black backdrop of the supplied logo was removed, and the artwork is packaged as a transparent PNG.
- The title layout recalculates on window/GUI-scale changes: menu width, button and icon sizes, text scale, spacing, user chip, branding, dropdown and footer are derived from the same reference size. A minimum control scale preserves readability in smaller windows.
- The dropdown is rendered above the title widgets, including in narrow windows. The original native panorama, blur fix and functional menu actions remain.
- Automated layout geometry checked at 9 logical viewport sizes, from 240×160 through 2560×1080. Actual graphical Minecraft resize testing remains pending.

## 0.1.4 sizing hotfix
- Main pill size at 960×540 GUI coordinates: 250×30, formerly 238×26.
- Icon button base: 26×26, formerly 22×22; icon remains 14×14 at that scale. Quit pill 136×22.
- Cryon logo replaces the left switch glyph in both custom and vanilla title menus.
- The existing text scale, icon content sizes, colors, actions, skin/head and native panorama are unchanged. The GUI layout preserves scaling and hitboxes.
- Build route: targeted hotfix of the verified 0.1.3 intermediary JAR; full Gradle cache was unavailable. New layout compiled with Java 21; ASM instruction analysis and nine geometry tests passed. In-game verification pending.

## Current preview validation
Native mixin hooks replace Fabric API callbacks. No full Loom rebuild or Minecraft launch was performed; see STANDALONE.md. Historical release notes above refer to older builds.

Version-specific port: static checks only; no full Gradle build or in-game test for this version.
