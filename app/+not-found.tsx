import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={styles.container}>
        <Text style={styles.title}>We couldn’t find that screen.</Text>
        <Text style={styles.body}>Head back to Seelia and keep exploring.</Text>
        <Link href="/" style={styles.link} accessibilityRole="button">
          <Text style={styles.linkText}>Go to home</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 24,
  },
  title: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  body: { color: colors.secondaryInk, fontSize: 15, marginTop: 10, textAlign: 'center' },
  link: {
    alignItems: 'center',
    backgroundColor: colors.lavender,
    borderRadius: 15,
    justifyContent: 'center',
    marginTop: 22,
    minHeight: 48,
    paddingHorizontal: 20,
  },
  linkText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
