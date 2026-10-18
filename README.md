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
- `theme/` — shared palette
- `database/` — SQLite initialization, versioned migrations, and typed repositories
- `services/` — local photo, speech, and activity orchestration; no network services are active
- `ai/` — provider-independent recognition request/response contracts
- `hooks/` — database-backed screen state
- `types/` — shared domain types
- `tests/` — repository, migration, and AI contract tests; test-only mock service
- `assets/` — app assets

SQLite opens `seelia.db` locally and applies ordered, transactional migrations using SQLite's `user_version`. Migration v1 stores learning cards; v2 adds caregiver preferences and minimal activity-session summaries without changing card data. Camera/gallery selection copies chosen photos into the app's document storage; card metadata is stored in SQLite. Card creation, editing, and deletion are implemented. The Library supports local text search and category filtering.

Card Explorer and Listen & Find are playable with saved cards. Listen & Find needs at least two cards and records only completed prompt counts; it does not save individual wrong answers. Activity history and caregiver preferences can be cleared/changed locally without removing learning cards. Text-to-speech uses the device's installed voice services. Available languages and offline behavior differ by device, so an installed or offline voice is not guaranteed. Speech and navigation have not been verified on physical iOS or Android devices.

No child profile or health information is collected. Photos and cards stay on this device and are not sent to an AI service or uploaded. Deleting a card also removes its app-managed photo. Activity history contains only local session type, date, completion, and aggregate counts; clearing it does not delete cards or photos.

Automated tests cover repositories, migration behavior, game-question rules, preferences, and mocked speech behavior. Database tests use a mocked SQLite executor; migrations and repositories have not been exercised against a device's native SQLite runtime. Camera, photo picker, persistent photo storage, device voices, and navigation require physical-device verification.

## AI and privacy boundary

The app does not call an AI provider, request credentials, or upload images. Recognition is represented only by typed interfaces and consent/review helpers in `ai/recognition.ts`; the deterministic mock is under `tests/fixtures/` and is not imported by application code. A future recognition implementation should send requests only through a secure backend, require explicit caregiver action and disclosure before any image is transmitted, and require caregiver review before using suggested labels. Do not put provider keys in the app or EAS client environment.

Future product work must define caregiver consent, retention/deletion behavior, privacy disclosures, and appropriate child-safety and legal review before collecting or transmitting any information. This project makes no legal-compliance claim.

## EAS builds

`eas.json` provides development, preview, and production build profiles only; the development profile uses `expo-dev-client`. No build, submission, or deployment has been started. Before building, configure the intended application identifiers and EAS project in the deployment account.
