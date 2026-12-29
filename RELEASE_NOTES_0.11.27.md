# Cryon Client 0.11.27

Extract the Update ZIP into the 0.11.26 repository root and replace matching files.
Run `node scripts/clean-old-cryon.mjs` before committing. This removes only recognized older Cryon JARs in the source assets. The full source ZIP already contains a clean bundle.

The 21 supported Fabric builds use CryonHUD 0.4.7 and CryonMenu 0.2.6 from the supplied ESC Pause Menu update. New profiles install the matching pair. On Play, recognized old copies are backed up outside mods and replaced. Disabled copies remain disabled. Duplicate, renamed and modified JARs may require manual review.

Use the existing Windows preview workflow to build. Check ESC in singleplayer and multiplayer after installing the preview.
