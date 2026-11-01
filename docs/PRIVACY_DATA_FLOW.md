# Privacy and Data Flow

Reviewed 2026-11-01 against the Seelia source, package manifest, and Expo configuration.

## Application data

| Data | App storage/use | Sent by Seelia to an app service? | Retention and deletion |
|---|---|---|---|
| Learning-card labels, categories, descriptions, optional caregiver phrases, favorite flag, timestamps, and photo URI | Local SQLite database | No app-level request or backend exists in the reviewed source | Remains until the caregiver deletes the card or uses Delete all learning data |
| Selected learning-card photo | Copied into the app's document directory; URI stored in SQLite | No; simulated recognition does not inspect or upload it | Removed on card deletion or full learning-data deletion when filesystem cleanup succeeds |
| Collection names and memberships | Local SQLite database | No | Delete a collection or use Delete all learning data |
| Caregiver preferences and onboarding completion | Local SQLite database | No | Reset learning settings; preferences are retained when learning data is deleted |
| Activity type, timestamps, completion flag, aggregate counts, optional collection reference | Local SQLite database | No | Clear activity history or use Delete all learning data |
| Recognition mock request and response | In-memory app flow; deterministic generic example | No | Not persisted as a separate recognition record |
| Text requested for speech | Passed to the operating system's installed speech engine | The app has no speech-provider network client. OS/voice-provider handling is outside Seelia's control and may depend on voice and device settings | Governed by the system speech engine; Seelia does not retain speech recordings |

## Permissions and external system components

- Camera access is requested only after the caregiver chooses **Take photo**. Denial leaves gallery selection/manual entry available.
- Photo-library selection is initiated through the system picker. The OS may control its own temporary picker/cache data; Seelia copies the selected item into its managed app directory.
- Seelia does not request microphone access.
- The app is configured with a fixed light appearance and portrait orientation. Operating-system backups may include app data depending on platform and user settings.
- The source contains no app backend, analytics, advertising, AI provider, or image-upload request. Build tools and package installation may use the network during development/building; those are not app runtime data flows.

## Privacy limits

Local storage is not encrypted by Seelia. Backup exclusion, OS-level protection, uninstall cleanup, and deletion durability depend on platform behavior. A file-cleanup error can leave an orphaned app-managed photo; the app reports cleanup failures but does not promise secure erasure. Do not enter sensitive personal details into card text or speak sensitive labels without reviewing device speech settings.

This inventory is an engineering source review, not a legal determination of Apple or Google disclosure classifications. Re-review after dependency, platform, or data-flow changes.
