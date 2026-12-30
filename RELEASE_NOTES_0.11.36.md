# CRYON CLIENT 0.11.36

Bundled Fabric releases now ship CryonHUD 0.4.9, CryonMenu 0.2.9 and CryonFPS 1.0.0. On Play the launcher upgrades verified previous files, keeps backups outside mods and adds FPS once. Disabled mods stay disabled. Deleted mods and explicitly cleared packs stay removed. Custom or duplicate files are left for manual review.

For source updates from 0.11.33 through 0.11.35, extract into the project root and run `node scripts/clean-old-cryon.mjs` before committing. The script checks hashes before removing outdated launcher assets. Run the Windows publish workflow on main. Test in Minecraft before public distribution. Performance varies with hardware and game settings.
