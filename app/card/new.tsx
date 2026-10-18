import { Stack } from 'expo-router';

import { CardEditor } from '@/components/ui/CardEditor';

export default function NewLearningCardScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'New learning card', presentation: 'modal' }} />
      <CardEditor />
    </>
  );
}
