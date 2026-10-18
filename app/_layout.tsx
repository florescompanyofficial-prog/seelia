import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { DatabaseProvider } from '@/database/DatabaseProvider';
import { SelectedPhotoProvider } from '@/hooks/SelectedPhotoContext';

export default function RootLayout() {
  return (
    <DatabaseProvider>
      <SelectedPhotoProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }} />
      </SelectedPhotoProvider>
    </DatabaseProvider>
  );
}
