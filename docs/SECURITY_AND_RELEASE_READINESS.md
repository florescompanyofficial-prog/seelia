# Seelia Security and Release Readiness

Last reviewed: 2026-11-01

## Current implementation

- The app has no authentication, backend, analytics, advertising, or AI-provider integration.
- Recognition is a deterministic local mock that returns a generic example; it does not inspect or transmit the selected photo. Live recognition remains unavailable even if a caller supplies a consent flag.
- Caregiver approval is required before a reviewed suggestion can be saved as a learning card.
- Card metadata, collection membership, preferences, and aggregate activity summaries use local SQLite. Chosen photos are copied to the app's document directory. Repository writes use bound parameters and validate user-entered fields.
- Favorites and last-practiced timestamps are local card metadata. They do not retain individual activity answers.
- Settings can reset preferences without removing cards, clear session summaries, or delete all cards, app-managed photos, collections, and activity summaries after explicit caregiver confirmation. Preference records are retained during the full learning-data deletion.
- Expo Image Picker access is user initiated. App copy explains that the selected photo is stored locally and not sent to an AI provider.
- The app does not implement application-level encryption, account sync, data export, remote backup controls, or secure deletion. App data and photos may be included in operating-system-managed device backups depending on device settings. Uninstalling the app may remove its local data.
- Spoken card labels are passed to the operating system's installed text-to-speech engine. Seelia cannot guarantee that a selected system voice is offline or that its provider does not use network services; caregivers should review device voice settings before speaking sensitive text.
- No child profile, health record, voice recording, or individual incorrect-answer history is collected. Activity history does retain activity type, collection name when available, timestamps, completion state, and aggregate counts.
- A photo can remain as an orphaned app-managed file if the database update/delete succeeds but filesystem deletion fails. The app reports cleanup failure; reinstalling or deleting all app data removes the orphan. Do not promise forensic secure erasure.

## Security and privacy checks

- [x] No provider credentials, image-upload endpoint, or live recognition implementation is present.
- [x] Live recognition fails closed; affirmative consent alone cannot activate it.
- [x] Card and collection data access is local; SQL values supplied by users are parameterized.
- [x] Migrations are additive, ordered, and executed transactionally; future schema versions are rejected without destructive fallback.
- [x] Foreign-key enforcement is enabled on the SQLite connection for collection membership cleanup.
- [x] Photos are stored under the app document directory; deletion only removes files under Seelia's managed image directory.
- [x] Full local learning-data deletion is explicit, transactional for SQLite records, and reports photo cleanup failures without deleting caregiver preferences.
- [x] App privacy copy describes local processing and simulated recognition.
- [x] Source review found no implemented app-level network client, image-upload path, analytics, advertising, or AI provider integration.
- [ ] `npm audit --omit=dev` reports 12 moderate transitive `glob`/`minimatch` advisories. The full install-time audit reported 46 advisories (1 low, 44 moderate, 1 high). Bundle-level reachability was not verified; treat this as an open supply-chain risk. The suggested forced remediation would downgrade Expo to SDK 51; no unsafe override or forced downgrade was applied.
- [ ] Native SQLite migration, rollback, and cascade behavior have not been verified on physical iOS or Android devices.
- [ ] Device backup/restore behavior, filesystem cleanup under low-storage conditions, and platform permission prompts require device testing.
- [ ] A privacy/legal review and caregiver consent process are required before any real child-data collection or external processing.

This checklist is an engineering review, not a penetration test, compliance certification, or legal opinion.

## Expo and EAS configuration

- Expo SDK is 58 (`expo` 58.0.22); configured iOS bundle identifier and Android application ID are `com.seelia.learning`. Expo project ID is configured in `app.json`; account access and signing credentials have not been verified.
- Image Picker permission strings are configured; microphone permission is not requested.
- Development and internal preview EAS profiles are present. The production profile explicitly targets an Android app bundle.
- The production profile does not include signing credentials. No credential generation, EAS build, store metadata, privacy declarations, or distribution submission has been performed.
- Package compatibility and JavaScript bundle exports can be checked locally, but neither proves that native projects build, sign, install, or behave correctly.
- No EAS cloud build, paid build, store submission, or deployment has been started.

## Release blockers

Do not call this app production-ready until the release owner has:

1. Reviewed and approved data disclosures, child-safety practices, privacy policy, retention/deletion wording, and applicable legal requirements.
2. Configured the intended EAS project, signing credentials, store identifiers, support contacts, and store privacy declarations outside source control.
3. Completed clean native development/production builds and installation on supported iOS and Android devices.
4. Verified camera/gallery permissions, app restart and upgrade migrations, collection deletion, activity history, device backup/restore expectations, screen readers, text scaling, and speech behavior.
5. Tested crash-free core flows and recovery from denied permissions, interrupted app use, low storage, and database/filesystem errors.
6. Completed a privacy-reviewed caregiver pilot and triaged the feedback before any public distribution.

## Final local validation record

TypeScript, lint, 54 automated Jest tests, Expo dependency compatibility, and iOS/Android JavaScript bundle exports passed on 2026-11-01. The Android JavaScript bundle also completed inside Gradle, but native assembly was blocked by a Windows CMake/Ninja path-length error; no native artifact or device test resulted. See the release candidate report and pilot docs for remaining blockers.
