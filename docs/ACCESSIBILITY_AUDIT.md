# Accessibility Audit

Date: 2026-11-01  
Method: source-level review of onboarding, Home, Library, card editing/detail, Collections, Activities, Explorer, Listen & Find, Settings, history, dashboard, privacy, and shared UI components.

## Source review

- Interactive shared controls and most custom pressables expose accessible roles, labels, hints, or state.
- The app uses native text and controls with default font scaling; text is not globally fixed to a bitmap.
- Scroll containers and safe areas are present for long content. Card lists use `FlatList`.
- Listen & Find is untimed, permits retries, communicates calm text feedback, and uses labels when photos are absent or labels are enabled.
- Activity feedback/progress uses live-region semantics in relevant screens. Errors have visible retry/recovery paths.
- There are no decorative screen animations in the reviewed learning flows. The caregiver reduced-motion option remains available.
- The configured appearance is intentionally light. Dark-mode adaptation is not currently implemented.

## Verification not completed

No physical device or automated screen-reader session was run. Contrast was not measured with a dedicated tool. Dynamic type at the largest platform setting, TalkBack/VoiceOver focus order and announcements, keyboard/assistive access, landscape/tablet layouts, and switch access still require manual testing. A source review cannot establish WCAG conformance.

## Manual checklist

1. On Android, enable TalkBack and test onboarding through card creation, collection management, both activities, history, and full deletion.
2. Repeat on iOS with VoiceOver when an iOS device/build is available.
3. Increase system font/display size to maximum; check clipping, scrolling, dialogs, image choices, and tab labels.
4. Verify focus order, selected/disabled announcements, error announcements, and 44–48 dp touch targets.
5. Test reduced motion, portrait/landscape/tablet, and light/dark system appearance.
6. Measure text and control contrast for all theme states.

**Status:** no critical blocker identified in source review; manual accessibility verification remains a release blocker.
