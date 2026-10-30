import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { LearningCard } from '@/types/learningCard';
import { colors } from '@/theme/colors';

interface LearningCardPreviewProps {
  card: LearningCard;
  onPress?: () => void;
}

export function LearningCardPreview({ card, onPress }: LearningCardPreviewProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${card.label}, ${card.category}${card.is_favorite === 1 ? ', favorite' : ''}${card.description ? `, ${card.description}` : ''}`}
      accessibilityHint={onPress ? 'Opens this learning card' : undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && onPress ? styles.pressed : undefined]}
    >
      {card.image_uri ? (
        <Image source={{ uri: card.image_uri }} style={styles.photo} accessibilityLabel={`Photo of ${card.label}`} />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Text style={styles.imageSymbol} accessible={false}>✦</Text>
        </View>
      )}
      <View style={styles.copy}>
        <Text style={styles.label} numberOfLines={2}>{card.label}</Text>
        <Text style={styles.category}>{card.category}</Text>
        {card.description ? (
          <Text style={styles.description} numberOfLines={2}>{card.description}</Text>
        ) : null}
      </View>
      <View style={styles.trailing}>
        {card.is_favorite === 1 ? <Text style={styles.favorite} accessible={false}>♥</Text> : null}
        <Text style={styles.openNote} accessible={false}>View ›</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, flexDirection: 'row', gap: 13, minHeight: 78, padding: 12 },
  photo: { backgroundColor: colors.lavenderPale, borderRadius: 14, height: 58, width: 58 },
  imagePlaceholder: { alignItems: 'center', backgroundColor: colors.peachPale, borderRadius: 14, height: 52, justifyContent: 'center', width: 52 },
  imageSymbol: { color: colors.peachDark, fontSize: 22 },
  copy: { flex: 1 },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  category: { color: colors.tealDark, fontSize: 12, fontWeight: '600', marginTop: 3 },
  description: { color: colors.secondaryInk, fontSize: 12, lineHeight: 17, marginTop: 3 },
  openNote: { color: colors.lavenderDark, fontSize: 12, fontWeight: '700', marginLeft: 4, textAlign: 'center' },
  trailing: { alignItems: 'center', gap: 5 },
  favorite: { color: colors.lavenderDark, fontSize: 15 },
  pressed: { opacity: 0.8 },
});
