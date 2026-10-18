import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { LearningCardPreview } from '@/components/ui/LearningCardPreview';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useLearningCards } from '@/hooks/useLearningCards';
import { colors } from '@/theme/colors';

export default function LibraryScreen() {
  const { cards, loading, error, refresh } = useLearningCards();

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Your family's collection"
        title="Learning library"
        subtitle="Keep the people, places, and everyday objects your child knows close by."
      />

      <View style={styles.createCard}>
        <View style={styles.createIntro}>
          <View style={styles.plusMark}>
            <AppButton label="＋" variant="icon" disabled accessibilityLabel="Create a card, coming soon" />
          </View>
          <View style={styles.createCopy}>
            <ScreenHeader title="Make a learning card" compact subtitle="Photo and card creation are coming soon." />
          </View>
        </View>
        <AppButton label="Coming soon" disabled accessibilityHint="Card creation is not available yet" />
      </View>

      {error ? (
        <StateView
          kind="error"
          title="Your cards aren't available right now"
          description={error}
          actionLabel="Try again"
          onAction={() => void refresh()}
        />
      ) : loading ? (
        <StateView kind="loading" title="Loading your cards" description="Checking this device's library." />
      ) : cards.length === 0 ? (
        <StateView
          kind="empty"
          title="A space for familiar things"
          description="Your learning cards will appear here once card creation is available. Nothing has been added for you."
        />
      ) : (
        <View style={styles.cardList}>
          {cards.map((card) => (
            <LearningCardPreview key={card.id} card={card} />
          ))}
        </View>
      )}

      <InfoNotice
        title="Coming later"
        body="Browse by category and search your collection. These tools are previews only and aren't active yet."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  createCard: { backgroundColor: colors.lavenderPale, borderRadius: 20, marginBottom: 26, padding: 16 },
  createIntro: { alignItems: 'center', flexDirection: 'row', marginBottom: 14 },
  plusMark: { alignItems: 'center', backgroundColor: colors.white, borderRadius: 16, height: 50, justifyContent: 'center', width: 50 },
  createCopy: { flex: 1, marginLeft: 12 },
  cardList: { gap: 12, marginBottom: 22 },
});
