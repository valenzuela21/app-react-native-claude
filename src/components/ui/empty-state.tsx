import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '../themed-text';

export interface EmptyStateProps {
  title: string;
  description?: string;
  /** Short glyph shown in the badge. Text, so no icon dependency is needed. */
  glyph?: string;
  action?: React.ReactNode;
}

/** Placeholder for empty lists and screens with nothing to show yet. */
export function EmptyState({ title, description, glyph = '—', action }: EmptyStateProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.badge, { backgroundColor: theme.surfaceMuted }]}>
        <ThemedText type="subtitle" themeColor="textSecondary">
          {glyph}
        </ThemedText>
      </View>

      <ThemedText type="heading" style={styles.centered}>
        {title}
      </ThemedText>

      {description ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          {description}
        </ThemedText>
      ) : null}

      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.three,
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  centered: {
    textAlign: 'center',
  },
});
