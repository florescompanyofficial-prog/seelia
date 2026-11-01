# Store Submission Checklist

Status reviewed 2026-11-01. This is preparation, not a submission or compliance determination.

## Draft store listing

- **Name:** Seelia
- **Draft subtitle / short description:** Visual learning cards for familiar words
- **Draft full description:**  
  Seelia helps caregivers create picture-and-word cards for familiar everyday objects and explore them together. Keep cards on the device, organize them into collections and favorites, and choose from untimed activities with optional device speech. Caregivers can adjust text and activity preferences and clear locally stored learning data.  
  Seelia's recognition examples are simulated and do not analyze or upload photos. Seelia is an educational support tool, not a medical, therapeutic, diagnostic, or developmental assessment product. Device speech and backup behavior depend on operating-system settings.
- **Draft keywords:** picture cards, visual vocabulary, learning cards, word practice, caregiver tools
- **Release notes draft:** See [RELEASE_NOTES.md](./RELEASE_NOTES.md).

## Audience and policy review

- [ ] Decide and document the intended age range and whether the app is child-directed, caregiver-directed, or mixed audience. Do not infer adult-directed status from caregiver settings.
- [ ] Obtain platform-specific children's/family policy review, including parental/caregiver consent, external links, and any future SDK changes.
- [ ] Have qualified counsel/privacy reviewer assess applicable child privacy laws and the final privacy policy. No compliance claim is made.
- [ ] Review speech-provider, OS backup, picker, and package behavior against store data definitions.

## Data Safety / App Privacy

- [ ] Map every data type and purpose to current Apple App Privacy and Google Play Data Safety definitions.
- [ ] Determine how OS-level speech providers and device backups affect required disclosures.
- [ ] Verify app-level collection/sharing answers against a release binary and dependency inventory; do not select "no data collected" by assumption.
- [ ] Verify deletion disclosures, including residual OS backups and non-secure filesystem deletion.
- [ ] Publish a privacy policy at a developer-controlled URL; none is configured in this repository.
- Internal content draft: [PRIVACY_POLICY_DRAFT.md](./PRIVACY_POLICY_DRAFT.md). It is not publication-ready until publisher/contact details and legal review are complete.

## Store assets and support

- [ ] Replace/review current generic geometric app icon and splash artwork with approved production branding. Do not submit the current assets without owner approval.
- [ ] Capture real screenshots from a tested release candidate: Home, Library, card detail, Explorer, Listen & Find, caregiver accessibility settings.
- [ ] Provide support URL/email, privacy-policy URL, and any required terms. These were not supplied and must not be invented.
- [ ] Confirm app name, description, screenshots, and age rating do not claim medical or therapeutic effects.

## Build and account actions

- [ ] Confirm account ownership/access for the configured EAS project.
- [ ] Configure production Android keystore and Apple signing credentials through the authorized account; never commit them.
- [ ] Produce and install signed Android AAB / iOS build; complete device regression tests.
- [ ] Configure store listing, content/age ratings, privacy forms, and review credentials.
- [ ] Obtain developer/legal approval before submission. No store submission or approval has occurred.
