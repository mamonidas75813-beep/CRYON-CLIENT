# Cryon HUD 0.4.0 — standalone preview, Fabric 1.20.6

Original Cryon configuration panel and HUD engine in one client-side mod. It is **not** a OneConfig or EvergreenHUD fork and requires no Polyfrost mod, PolyCompose, Kotlin, OneClient, or other client library. Fabric Loader is the only installed mod-platform requirement. Cryon Menu 0.2.0 is optional.

## Install (Windows)
- Use Minecraft Java 1.20.6, Java 21, Fabric Loader 0.16.10+. Fabric API is not required.
- Remove the old CryonHUD alpha or 0.2.0 bridge JAR; never keep two versions of the same mod ID in one instance.
- Put the 0.4.0 JAR in your active instance's mods folder (typically %APPDATA%\.minecraft\mods).
- Keep CryonMenu 0.2.0 if you use the separate Cryon title menu. Its HUD icon/Right Shift placeholder is redirected to Cryon Workspace by the new HUD on the next client tick. The menu remains an independent mod.
- In game, Right Shift opens the workspace; H opens the layout editor. Without CryonMenu the vanilla title screen Cryon shortcut remains available.
- In Workspace > Settings enable/disable UI sounds (default on). Native Minecraft button click audio is used for workspace and editor actions; master game volume applies.
- Custom text currently reads the `customText` field in `config/cryonhud.properties`. Close the game before changing it; maximum 80 characters. Search for Custom Text in the panel and enable its widget.

## Features
60 catalog entries: 46 implemented (some simplified), 14 planned/disabled. 33 draggable HUD widgets:
FPS, coordinates, direction compass, clock, memory, resource packs, server address, ping, estimated TPS, day, speed, saturation, armor, potion effects, keystrokes, CPS, active modules, attack chain, recent chat, target block, target health, waypoint distance, TNT timer, health, hunger, facing, held item, item durability, in-game time, play time, custom text, date, memory percentage.

Other implemented utilities: zoom, full brightness using vanilla gamma, remove hurt shake, hide boss bar, scoreboard visibility, visual time, block outline, hitboxes, crosshair, auto sprint, toggle sneak, quick messages, notifications and durability warning. No proprietary artwork, engine, sounds, services or code from Polyfrost included.

Workspace: search and categorization, enabled states, per-widget style, opacity, roundness, text/background color, preview, three presets, persistent settings. Editor: drag, Shift multi-select, right-drag box select, scroll resize, grid/snap, undo/redo, keyboard nudge and reset.

Previous reference-only modules remain visibly unavailable rather than fake toggles. Advanced stock parity (full inventory graphic, item tracker, mouse trail, custom image, external weather/social stats, skin preview, biome, etc.) is not implemented in this build. Combo counts attack attempts, TPS is estimated, play time is elapsed time in current world session. Test compatibility with your other mods/server rules.

## Build
Requires full JDK 21 and internet for Gradle/Fabric/Minecraft dependencies. Run BUILD-WINDOWS.bat or Gradle 8.10.2 `gradle --no-daemon clean build`. Output: build/libs. GitHub Actions can build in a repository you control.

The delivered JAR is a targeted binary update of the existing remapped CryonHUD alpha artifact, preserving its working-format Minecraft/Fabric class mappings and original mixin refmap. New standalone core and compatibility helpers were compiled with Java 21; the included hotfix tool patches the preexisting mapped bytecode. Full Loom rebuild and real game launch were not available in this execution environment. Small editor audio trigger differences (binary: accepted click/release; source: toolbar and drag release) may exist between the offline hotfix and a source rebuild.

See TEST-RESULTS.txt. Check startup, opening both menus, live widgets, drag/resize and sound in a disposable 1.20.6 Fabric profile before deploying to users.

### 0.3.1 — Direction and Block Overlay only
- Direction: rounded translucent compass, centered cyan heading marker, separate cardinal labels and degree ticks (Minecraft yaw convention).
- Block Overlay: native item model, localized block name, divider, and fallback icon for blocks without an item. Live HUD hides when no block is targeted; editor/preview shows grass block.
- Existing per-widget scale, background, text colors, shadow, opacity, rounding and position remain available.
- Existing module menu, editor controls and world outline behavior remain unchanged.
- Built as targeted binary patch from 0.3.0. See TEST-RESULTS.txt and hotfix-tool/WidgetPatch.java. Normal Loom rebuild remains supported by the source layout.

### 0.3.2 — Remaining UI redesign
- Module catalogue: original Cryon glass-style frame, responsive 2–4-column icon cards, status strips, module detail access, search and filters.
- HUD editor: centered toolbar, searchable Add HUD palette, module enable/disable, detail gear, existing drag/grid/snap/multi-select/undo/redo controls.
- Module details: grouped layout / appearance controls, clickable/drag-adjustable sliders, color hex inputs, styled toggles, preview panel and reset/done. Direction gets persisted cardinal label / degree marker toggles.
- Presets, settings and existing basic chat/cosmetics pages retain their functionality and use the revised shared controls. Pending modules explicitly remain planned. No new gameplay capabilities or backend supplied.
- Built as a targeted replacement JAR from 0.3.1 using cached Minecraft 1.20.6/Fabric API classes. See TEST-RESULTS.txt. A full Gradle Loom rebuild is the preferred production build.

### 0.3.3 — Premium icons, remembered menu size and Extreme FPS
- All 60 module cards now use Lucide vector artwork as high-resolution antialiased transparent textures, plus 11 toolbar/utility icons. Original user-provided Cryon mark reused from CryonMenu. No block-drawn icon renderer remains.
- Enabled and active navigation text is white without shadow; dark-teal active surfaces keep the white text readable with cyan accents.
- Use the header minus/plus controls or bottom-right resize grip to set menu size. Preferred GUI width/height save to cryonhud.properties. Temporary smaller Minecraft windows clamp the display without overwriting the preference.
- Open Boost tab (or FPS module details > Extreme FPS). Enable writes a durable graphics backup before applying native client settings: up to 6 render chunks, up to 75% entity distance, fast graphics, minimal particles, clouds/shadows/AO off, biome blend 0, VSync off, FPS limiter set to the game's unlimited value. No server changes, process priority, unsafe hardware tweaks or fabricated FPS counter.
- Restore reverts saved options still at the boosted value and preserves individually adjusted manual options. Disable Boost before uninstalling CryonHUD, since changed Minecraft options are persisted. Performance depends on hardware, scene and other mods; visuals/far-view distance are reduced, and unlimited rendering may increase heat and power.
- Previous HUDs, gameplay modules and mixins are preserved. Pending modules remain planned.
- This JAR is a targeted update against the mapped 0.3.2 base. Full Loom rebuild and real game testing remain recommended. See TEST-RESULTS.txt.

## Current preview validation
Native mixin hooks replace Fabric API callbacks. No full Loom rebuild or Minecraft launch was performed; see STANDALONE.md. Historical release notes above refer to older builds.

Version-specific port: static checks only; no full Gradle build or in-game test for this version.
