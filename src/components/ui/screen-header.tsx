import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from '../themed-text';

/**
 * Title block shared by every top-level screen, so headings keep the same
 * size, spacing and alignment across tabs.
 */
export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Rendered to the right of the title, typically a primary action. */
  action?: React.ReactNode;
}

export function ScreenHeader({ title, subtitle, action }: ScreenHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <ThemedText type="title" style={styles.title}>
          {title}
        </ThemedText>
        {action}
      </View>

      {subtitle ? (
        <ThemedText type="small" themeColor="textSecondary">
          {subtitle}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  title: {
    flexShrink: 1,
  },
});
