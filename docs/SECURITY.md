# Security Policy

## Supported release

The current application version is 1.0.0. It is an unreleased prototype; no public production release is available.

## Reporting a security concern

Do not include child photos, card labels, personal details, credentials, or other sensitive material in a public issue or report. A private security contact has not yet been configured for this project. The project owner must establish and publish a private reporting channel before inviting pilot participants or accepting public reports.

## Current safeguards and limitations

- Seelia has no app account, backend, analytics tracker, advertising SDK, AI provider key, or image-upload implementation.
- Photos and card records are kept in app-managed local storage, subject to OS backup settings.
- The app does not provide application-level encryption or forensic secure deletion.
- System text-to-speech receives requested labels; its network behavior depends on the device and selected speech engine.
- See [SECURITY_AUDIT.md](./SECURITY_AUDIT.md) and [PRIVACY_DATA_FLOW.md](./PRIVACY_DATA_FLOW.md) for audit evidence and data boundaries.

This policy is not a compliance certification or a promise of production security.
