# Security Audit

Date: 2026-11-01  
Scope: application source, configuration, local SQLite and photo handling, permissions, routing inputs, logging, AI boundary, network calls, and dependency audit.

## Results

- Read-only security review found no actionable application vulnerability in the reviewed changes.
- Source search found no app-level HTTP client, upload endpoint, analytics, advertising, AI provider, or credential-bearing environment configuration.
- SQLite queries use bound values in repositories; schema migrations are additive and transactional.
- Image picker use is user initiated. Camera permission is requested in context, while library selection and manual card entry remain alternatives.
- Card deletion and full learning-data deletion are explicit caregiver actions. Full-delete database writes run in a transaction; managed photo deletion is limited to Seelia's image directory. A failed file deletion is reported, not described as secure erasure.
- No application-level encryption or backup exclusion is implemented. OS backup behavior is device-dependent.
- Speech text is handed to the OS text-to-speech engine. Its provider may have network behavior outside Seelia's control.

## Dependency audit

After aligning packages with Expo SDK 58.0.22, `npm audit --omit=dev` on 2026-11-01 reported 12 moderate advisories in transitive `glob` and `minimatch` dependency paths. The full install-time audit reported 46 advisories across production and development dependencies (1 low, 44 moderate, 1 high). The audit does not establish whether those paths are reachable from the shipped application bundle; bundle-level dependency reachability was not independently verified.

The suggested `npm audit fix --force` would downgrade Expo to SDK 51, so it was not run. No major-version override was added without compatibility evidence. Treat the advisories as an open build supply-chain risk and re-evaluate after compatible upstream Expo package fixes. Do not treat this source review as a penetration test.

## Remaining verification

- Native SQLite migration/rollback, local filesystem behavior, picker permissions, device backup/restore, and deletion behavior still require Android/iOS device validation.
- Verify OS text-to-speech privacy/offline behavior per target device and voice.
- Configure a private security reporting contact before public pilot/release.
- Complete independent privacy/legal review; no compliance certification is claimed.
