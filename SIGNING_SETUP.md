# SignPath Foundation setup — free if approved
Apply at https://signpath.org/ and read https://signpath.org/terms (free code signing for eligible OSS projects; no entitlement or approval guarantee).
 
Before applying: complete PUBLICATION_CHECKLIST.md; keep only appropriately licensed components and verifiable builds, publish a reviewed open-source repo and an appropriately labeled existing release, build reputation, enable MFA, and document maintainers and actual signing roles. This project includes preview JARs and unverified artwork/video permissions; resolve those before public distribution/signing. The Foundation's certificate stays with SignPath; no personal PFX/keys are downloaded. 
 
After provider approval, add the SignPath GitHub App to the reviewed launcher repo and configure their trusted build system, artifact definitions and signing policy for the two-stage build. Confirm with the provider which artifacts, metadata enforcement and source-to-JAR process they require. Every production signing request must receive the required manual approval.
 
Repository Settings > Secrets and variables > Actions:
- Secret: SIGNPATH_API_TOKEN (submitter token provided by SignPath, never commit)
- Variables: SIGNPATH_ORGANIZATION_ID, SIGNPATH_PROJECT_SLUG, SIGNPATH_POLICY_SLUG, SIGNPATH_APP_ARTIFACT_SLUG, SIGNPATH_SETUP_ARTIFACT_SLUG, SIGNPATH_PUBLISHER_NAME (approved certificate subject or CN matching the actual certificate), PUBLIC_RELEASE_REVIEWED (true only after checklist)
- Optional PARTNER_REPOSITORY, PARTNER_BRANCH, RELEASE_REPOSITORY as documented in GITHUB_SETUP.md.
- Optional RELEASE_TOKEN (only for explicitly separate release repo, narrowly scoped to its releases). Omit when using the default same-repo setup.
 
The existing Windows workflow builds, requests signing of the launcher, verifies Authenticode, packages the signed executable, requests installer signing, verifies signature, generates update SHA-512 from signed bytes and uploads artifacts. Manual dispatch does not publish. Exact stable version tags create drafts only after the checks pass. Inspect the signed installer, metadata and clean Windows update flow before publishing.
No self-signed workarounds or disabled verification. Official connector guide: https://docs.signpath.io/trusted-build-systems/github.
