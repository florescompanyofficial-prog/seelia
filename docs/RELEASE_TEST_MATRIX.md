# Release Test Matrix

Updated 2026-11-01. Automated results are from this worktree. No physical iOS device was tested. Do not interpret JavaScript bundle export as a native build.

| Test | Expected | Actual result | Environment/evidence | Status |
|---|---|---|---|---|
| TypeScript strict check | No type errors | `npm.cmd run typecheck` passed | Windows; SDK 58.0.22 | PASS |
| Lint | No lint errors | `npm.cmd run lint` passed | Windows; Expo lint | PASS |
| Automated tests | All suites pass | 54 tests, 14 suites passed | Jest / mocked DB and service tests | PASS |
| Expo package compatibility | Installed versions match SDK | `npx.cmd expo install --check` passed | SDK 58.0.22 | PASS |
| Android JS export | Bundle exports | Successful after setting web output to single-page mode | Metro export; not native | PASS |
| iOS JS export | Bundle exports | Successful | Metro export; not native | PASS |
| Native Android release-variant build | Build without Metro | Android bundle succeeded; Reanimated CMake/Ninja could not create a generated path under the long Windows workspace path; no APK/AAB produced | Local Gradle; path-length blocker | BLOCKED |
| Native Android install/launch | Install and launch | Not run; Pixel 8 AVD process exited with a host error | Android emulator | NOT RUN |
| Database v1–v6 on native SQLite | Migrate without data loss | Jest uses mocked SQLite; native migration not yet tested | Android/iOS required | NOT RUN |
| Onboarding/card/collection/activity journey | Complete and persist across restart | Not yet manually completed | Release variant/device required | NOT RUN |
| Offline journey | Core flows work with networking disabled | No device-level offline test | Device required; speech can depend on system voice | NOT RUN |
| Permission denial/cancellation | Recover without crash | Source-level fallback exists; not device tested | Android/iOS required | NOT RUN |
| Data deletion and photo cleanup | Confirm, delete rows/files, report failures | Repository tests cover transaction and failure behavior; native file deletion not tested | Jest + native device required | PARTIAL |
| TalkBack/VoiceOver and maximum text | Usable focus, labels, no clipping | Source review only | Android/iOS required | NOT RUN |
| Large-library performance and image memory | Responsive scroll without memory pressure | No profiling or large fixture run | Device/emulator required | NOT RUN |
| Production signing/App Store AAB | Signed store artifact | No production credentials/build; generated Gradle template uses debug signing for local release variant | EAS account/credentials needed | BLOCKED |
| iOS native build | Signed iOS artifact | Not available locally; no iOS signing/build performed | macOS/EAS + Apple credentials | BLOCKED |
| Store policy/legal review | Accurate disclosures/approval | Draft checklist only; no review/submission | Developer/legal/store action | BLOCKED |

### Results discipline

Capture device model, OS/API level, app version/build identifier, screenshots/logs, test date, and result when manual tests are performed. Do not put participant data or photos in evidence. Stop pilot testing if data is unexpectedly transmitted or a deletion/data-loss defect appears.
