# CRYON CLIENT 0.11.32

EliteMC (play.elitesmp.fun) and BloomMC (play.bloommc.fun) occupy the first and second partner slots. Each partner Play button sends its own address to the selected Minecraft profile. Each launch refreshes the gold-star entries in that profile's Multiplayer list. The old launcher-branded Solvane MC entry is removed. Custom-named entries are preserved.

To update 0.11.31, extract the update into the repository root, including .github/workflows. The four unreferenced solvane-mc.png and solvane-mc-64.png files in assets/partner-servers and partner-feed/images may be removed. The full source already omits them.

The Windows build defaults to partner-feed/partners.json in the client repository. If PARTNER_REPOSITORY points elsewhere, update that feed too or remove the override to use this repository. Use new filenames for future image changes. Keep partner-feed and the bundled fallback in sync. Use the CRYON CLIENT Windows (unsigned) workflow for a new installer.

Direct joining depends on compatible client/server versions, server availability and authentication. Tests used an offline launch stub. The Windows Tauri build remains unsigned, with Microsoft sign-in unavailable.
