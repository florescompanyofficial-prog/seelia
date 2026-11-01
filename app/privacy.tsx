import { router, Stack } from 'expo-router';

import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';

export default function PrivacyInformationScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Privacy & AI information' }} />
      <Screen>
        <AppButton label="Back to Settings" variant="text" onPress={() => router.back()} />
        <ScreenHeader
          eyebrow="For caregivers"
          title="Privacy & AI information"
          subtitle="A clear summary of what Seelia does today and what it does not do."
        />
        <InfoNotice
          title="Your cards stay on this device"
          body="Learning cards, caregiver preferences, collections, and activity summaries are stored in Seelia's local app data. Chosen photos are copied to the app's document storage. Seelia does not send cards or photos to an AI service."
        />
        <InfoNotice
          title="Recognition is only a simulated example"
          body="The optional example suggestion does not inspect the photo or identify an object. Live recognition is unavailable. No AI provider or image-upload service is connected."
        />
        <InfoNotice
          title="Device storage and backups"
          body="Seelia does not add its own encryption or control device backups. The operating system may include app data in backups according to your device settings. Deleting a card removes its Seelia-managed photo when file cleanup succeeds; this is not guaranteed secure erasure."
        />
        <InfoNotice
          title="Activity summaries"
          body="Seelia records activity type, time, completion, and aggregate counts. Listen & Find does not store individual wrong answers. Clearing activity history does not remove cards or photos."
        />
        <InfoNotice
          title="Device speech"
          body="When you ask Seelia to speak a label, it passes that text to the device's installed speech engine. Voice processing and offline availability depend on the operating system, selected voice, and device settings; Seelia cannot control whether a system speech provider uses network services."
        />
        <InfoNotice
          title="No account or tracking"
          body="This app does not require an account and does not include advertising or analytics trackers. It does not collect child profiles or health information."
        />
        <InfoNotice
          title="Future changes"
          body="Any future external photo processing would require a separately reviewed implementation, clear disclosure, and a caregiver action. It is not enabled in this app."
        />
      </Screen>
    </>
  );
}
