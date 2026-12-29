# Code signing policy
Status: PROPOSED — SignPath enrollment not approved; no free certificate currently supplied. Maintainer must complete PUBLICATION_CHECKLIST.md.
 
- Committers: [record actual GitHub accounts/teams before enrollment].
- Reviewers: [record actual responsible accounts/teams before enrollment]. Review outside contributions and build/release workflow changes; protect the default branch.
- Approvers: [record actual SignPath release approvers before enrollment]. Enforce MFA on both platforms. Every production signing request must be manually approved as required by SignPath.
- Sign only reviewed artifacts built from the project source in trusted CI, with matching product name and version, according to approved artifact definitions. No unrelated binaries or private key export. Do not represent prebuilt JAR hash checks as reproducible source builds.
- Release verifier checks Authenticode publisher/status and final installer SHA-512; publishes a draft for final maintainer confirmation. If compromised, stop releases, revoke affected tokens and contact the signing provider.
- Privacy: see PRIVACY.md; disclose all external services.
 
After SignPath has accepted the project, add the provider-required attribution to the public home page, policy and release notes; do not claim current sponsorship before approval. See https://signpath.org/terms.
