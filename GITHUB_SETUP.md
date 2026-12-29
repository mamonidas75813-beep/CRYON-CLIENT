# CRYON CLIENT — two-repository setup
This ZIP is source code, not an installer. It is a private staging kit until the publication checklist is completed. All paths inside the ZIP are repository-root paths, including hidden .github files. No GitHub repository or account was modified by generating it.

## Repository names
Recommended names: **CRYON-RELEASES** (launcher source and future Windows releases) and **CRYON-PARTNERS** (partner list). The source repo was previously configured for CRYON-RELEASES. You may choose different names; replace OWNER with your actual GitHub username or organization. Keep both default branches main unless configured otherwise. Existing repos: preserve their Git history and live partner list rather than blindly overwriting.

## 1. Create the partner repo
Extract the separate partner ZIP into a new local folder. Review image permissions first. Create a GitHub repository named CRYON-PARTNERS. Push its contents, including .github. Make it public when cleared; verify this URL in an ordinary browser (replace OWNER):
https://raw.githubusercontent.com/OWNER/CRYON-PARTNERS/main/partner-feed/partners.json

Use Actions > Manage partner servers > Run workflow to add/remove records, or edit the JSON. See the partner ZIP README. To avoid 404 the repo, branch and file path must match exactly.

## 2. Launcher repo
Create CRYON-RELEASES. Extract this ZIP. Review PUBLICATION_CHECKLIST.md before making it public. Use Git (instead of uploading a ZIP as a single file).
For a newly created empty repo, use these commands from the extracted root:
```powershell
git init -b main
git add .
git commit -m "CRYON CLIENT v0.11.23 release preparation"
git remote add origin https://github.com/OWNER/CRYON-RELEASES.git
git push -u origin main
```
For an existing repository clone first, copy the intended changes, then commit/push normally; never force-push over existing history.

Repo Settings > Secrets and variables > Actions > Variables:
- PARTNER_REPOSITORY = OWNER/CRYON-PARTNERS (optional if same owner and default name)
- PARTNER_BRANCH = main (optional)
- RELEASE_REPOSITORY = OWNER/CRYON-RELEASES (optional, defaults to current source repo)
- PUBLIC_RELEASE_REVIEWED = true ONLY after all rights, mod source provenance and Windows tests in the checklist are satisfied; keep unset otherwise.
For local builds after the repo exists:
```
npm ci
npm run configure:release -- OWNER/CRYON-RELEASES main OWNER/CRYON-PARTNERS main
npm run check
npm test
npm run check:partners
npm start
```
The source checkout starts with blank remote configs to avoid broken URLs. The Actions builds inject the actual feed URL automatically. Previously downloaded portable versions cannot magically switch to the new feed: use a newly built version after setup.

## 3. Initial Windows preview (no certificate)
In Actions, run "Windows unsigned preview (no certificate)" from main. Download the resulting Actions artifact for private Windows testing. It never uploads a GitHub release and does not enable the signed updater. If you choose to make an unsigned public preview available after clearing redistribution rights, mark the GitHub release as a **prerelease**, attach only the explicitly UNSIGNED file(s) and checksums, and do not attach latest.yml. Use a prerelease tag such as v0.11.23-preview.1 rather than a stable tag reserved for signed release; the stable signing workflow is gated to exact version tags.
 
## 4. Apply for SignPath
Follow SIGNING_SETUP.md. Approval, enough reputation, and verifiable source provenance are required. No certificate, token or signing approval is bundled. Do not set a fake publisher or disable signature checks.

## 5. Signed releases (after approval)
Follow FULL_UPDATE_SETUP.md. For the first production release run the signed workflow manually, test the installer on Windows, then tag the reviewed source. The workflow creates a verified draft; publish it manually after final testing. Keep a separate prerelease for testing.
