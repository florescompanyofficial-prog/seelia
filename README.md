# Seelia

Seelia is an offline-first React Native app for helping families build visual vocabulary with familiar everyday objects. It targets iOS and Android with Expo, TypeScript, Expo Router, and Expo SQLite.

## Requirements

- Node.js compatible with the installed Expo SDK (Node 20.19.x or newer)
- npm
- Expo Go for quick device previews, or an iOS/Android development environment for native builds

## Run locally

```sh
npm install
npm start
```

Scan the QR code with Expo Go, or press `a` / `i` in the terminal for an available Android or iOS simulator. On Windows, Android development requires Android Studio and a configured emulator; local iOS builds require macOS. Native device behavior has not yet been verified on physical iOS or Android hardware.

If PowerShell blocks the `npm.ps1` shim, use `npm.cmd install` and `npm.cmd start` instead. The same applies to the check commands below (for example, `npm.cmd test`).
For a separately installed custom development build, start Metro with `npm.cmd run start:dev-client`.

Useful checks:

```sh
npm run typecheck
npm run lint
npm test
```

## Project layout

- `app/` — Expo Router screens and bottom-tab navigation
- `components/ui/` — shared accessible interface components
- `theme/` — shared color palette and spacing, type, radius, and touch-target tokens
- `database/` — SQLite initialization, versioned migrations, and typed repositories
- `services/` — local photo, device speech, activities, and explainable recommendations; no app-level network services are active
- `ai/` — typed recognition boundary, deterministic mock, and caregiver-approved card creation
- `ai/` — provider-independent recognition request/response contracts
- `hooks/` — database-backed screen state
- `types/` — shared domain types
- `tests/` — repository, migration, and AI contract tests; test-only mock service
- `assets/` — app assets

Release and pilot materials are in [`docs/SECURITY_AND_RELEASE_READINESS.md`](./docs/SECURITY_AND_RELEASE_READINESS.md), [`docs/SECURITY_AUDIT.md`](./docs/SECURITY_AUDIT.md), [`docs/PRIVACY_DATA_FLOW.md`](./docs/PRIVACY_DATA_FLOW.md), [`docs/ACCESSIBILITY_AUDIT.md`](./docs/ACCESSIBILITY_AUDIT.md), [`docs/RELEASE_TEST_MATRIX.md`](./docs/RELEASE_TEST_MATRIX.md), [`docs/RELEASE_CANDIDATE_REPORT.md`](./docs/RELEASE_CANDIDATE_REPORT.md), [`docs/STORE_SUBMISSION_CHECKLIST.md`](./docs/STORE_SUBMISSION_CHECKLIST.md), and [`docs/PILOT_GUIDE.md`](./docs/PILOT_GUIDE.md). The current release decision is **NOT READY** pending signed native builds, device verification, dependency advisory review, and store/legal actions. Caregivers can open the in-app Privacy & AI information screen from Settings for current storage and recognition disclosures.

SQLite opens `seelia.db` locally and applies ordered, transactional migrations using SQLite's `user_version`. Migration v1 stores learning cards; v2 adds caregiver preferences and minimal activity-session summaries; v3 adds the optional editable learning phrase; v4 adds persistent onboarding and accessibility preferences; v5 adds local collections, card memberships, and optional collection-scoped session references; v6 adds local favorite and last-practiced fields with indexes. These additive migrations preserve existing learning-card, preference, and activity data. Foreign-key enforcement is enabled for card and collection membership cleanup. Camera/gallery selection copies chosen photos into the app's document storage; card metadata is stored in SQLite. Card creation, editing, deletion, favorites, local sorting, and filtering are implemented.

The caregiver can open an optional **simulated example** from the card form, acknowledge its limitations for that request, edit all proposed fields, preview speech, and explicitly approve a new local card. The selected photo reference is passed in in-memory app state, not in a URL or external request. The deterministic mock always returns a generic “Example object”; it does not inspect the selected image, infer an object, or upload image data. The usual manual card entry remains available. Live recognition is explicitly unavailable; no backend or provider credentials exist in this project.

Card Explorer and Listen & Find are playable with saved cards, favorites, or a caregiver-selected collection. Listen & Find needs at least two cards and records only completed prompt counts; it does not save individual wrong answers. Last-practiced timestamps update locally as activity cards are shown; they are used only for the Library sort and are not an answer history or progress score. Collection membership is local and deleting a collection leaves cards and photos intact. Caregivers can clear activity history, reset learning preferences, or permanently delete cards, app-managed photos, collections, and activity summaries; settings remain when learning data is deleted. The in-app Help screen describes these flows and the privacy boundary. Home recommendations are deterministic and explainable, based on actual card dates/categories and aggregate local activity history; they do not identify per-card progress or profile a child. The optional onboarding saves its completion state locally, provides first-card guidance, and can be reopened in Settings. Caregivers can enable simplified two-choice mode and larger learning text; text also responds to the device's normal font scaling. A separate dashboard shows only local card/favorite/category/collection counts and summarized activity. Speech text is passed to the device's installed speech engine; engine network and privacy behavior varies by device settings and voice. Photos and records are not sent by Seelia to an AI provider or app backend. Speech, collection cascading deletes, and navigation still require physical-device verification.

No child profile or health information is collected. Seelia does not transmit photos or cards to an AI service. Data is stored in the app's local container, but the app does not encrypt it itself or control operating-system device backups; a device backup may contain app data based on device settings. Deleting a card also removes its app-managed photo when filesystem cleanup succeeds. Activity history contains local session type, date, completion, collection name when applicable, and aggregate counts; clearing it does not delete cards or photos.

Automated tests cover repositories, collection membership, migration behavior, game-question rules, preferences, mocked speech behavior, the recognition contract, approval validation, card creation, and recommendation ranking. Database tests use a mocked SQLite executor; migrations and repositories have not been exercised against a device's native SQLite runtime. Camera, photo picker, persistent photo storage, device voices, collection activity filtering, and navigation require physical-device verification.

## AI and privacy boundary

The app does not call an AI provider, request credentials, or upload images. The deterministic mock is explicitly marked simulated and imported only by the caregiver review flow. Live mode always returns unavailable. A future implementation must use an authenticated, rate-limited secure backend over TLS; validate request and response data; enforce an affirmative caregiver consent action for each photo; minimize retention and provide deletion controls; and keep all provider credentials server-side. The mobile app must never directly contact paid AI providers or embed API keys in client bundles or EAS public environment variables.

Future product work must define caregiver consent, retention/deletion behavior, privacy disclosures, and appropriate child-safety and legal review before collecting or transmitting any information. This project makes no legal-compliance claim.

## EAS builds

`eas.json` provides development, preview, and production profiles; the production Android profile explicitly targets an app bundle. Expo project ID and application identifiers are configured, but no production signing credentials or store build have been generated. Do not distribute local debug-signed artifacts. See the release-readiness report before any distribution.
