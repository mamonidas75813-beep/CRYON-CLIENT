# 0.11.28 – Delete mods only

Extract over 0.11.26 or 0.11.27 source. Run node scripts/clean-old-cryon.mjs in the repository, then commit and build the Windows preview.

Profiles → … → Delete mods only immediately removes all top-level .jar and .jar.disabled files in that profile's mods folder, including manually added mods. It keeps the profile, worlds, settings, and game files. Automatic starter retries stop for that profile. Use Mods to remove individual files. The separate optional full uninstall remains unchanged.
