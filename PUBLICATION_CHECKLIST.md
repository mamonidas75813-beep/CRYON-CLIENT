# Publication / signing readiness — BLOCKED until reviewed
The supplied staging kit preserves v0.11.35 functionality, the 42 exact Fabric preview JARs, and wallpaper. Do not treat an unsigned archive or a source ZIP as proof of code-signing eligibility.

Before making the repositories public:
- [ ] Verify you control the copyright or have redistribution permission for the user-supplied Winter Fox video (Wallsflow attribution in prior filename), partner artwork, the supplied winter cabin WebP, official Minecraft art/Steve skin and other projects' loader marks. If permission is not clear, replace those assets with original/licensed alternatives before any public push. Preserve license and attribution notices. The bundled ZIP is for private staging.
- [ ] Review the two supplied mod code/port trees under mod-source-reference, decide their applicable OSI-approved licenses, audit third-party content and place the appropriate LICENSE files in their source trees. The supplied JAR metadata lacked a license entry; do not represent them as MIT without authorization.
- [ ] Establish a clean, reproducible build pipeline for each of the 42 Cryon JARs from reviewed source. The supplied sources include bytecode-port scripts and baseline trees, not verified builds for all versions. The current launcher CI packages the prebuilt JARs; their SHA-256 catalogs only prove identical bytes, not source-to-binary provenance. Before seeking signing approval, arrange with SignPath how these binaries will be built and verified from source. No release approval is claimed.
- [ ] Review dependencies, their licenses, project documentation and security settings. Verify no credentials or local player data in Git history.
- [ ] Test profile creation, mod loading, Microsoft sign-in, server tools, and updater on a clean Windows PC. Test both mods together for every claimed release; these are compatibility previews.
- [ ] Enable GitHub MFA and review/protect default branch and releases. Record actual committers/reviewers/approvers in CODE_SIGNING_POLICY.md.
- [ ] Verify public partner JSON, images and account-controlled URLs. Sign only after provider approval.

Only the maintainer can set PUBLIC_RELEASE_REVIEWED=true, and only when all above are resolved. The automated release checks cannot establish legal rights or reproduce the preview mods.
