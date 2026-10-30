import { SymbolView } from 'expo-symbols';
import { Tabs } from 'expo-router';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/tokens';

const tabIcons = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  library: { ios: 'square.grid.2x2.fill', android: 'grid_view', web: 'grid_view' },
  activities: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  settings: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
} as const;

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.lavender,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingTop: spacing.xs,
          paddingBottom: spacing.sm,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarAccessibilityLabel: 'Home',
          tabBarIcon: ({ color }) => <SymbolView name={tabIcons.home} tintColor={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: 'Library',
          tabBarAccessibilityLabel: 'Learning library',
          tabBarIcon: ({ color }) => <SymbolView name={tabIcons.library} tintColor={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="activities"
        options={{
          title: 'Activities',
          tabBarAccessibilityLabel: 'Learning activities',
          tabBarIcon: ({ color }) => <SymbolView name={tabIcons.activities} tintColor={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarAccessibilityLabel: 'Caregiver settings',
          tabBarIcon: ({ color }) => <SymbolView name={tabIcons.settings} tintColor={color} size={22} />,
        }}
      />
    </Tabs>
  );
}
