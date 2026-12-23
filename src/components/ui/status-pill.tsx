import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '../themed-text';

export type StatusTone = Extract<
  ThemeColor,
  'success' | 'warning' | 'danger' | 'textSecondary' | 'primary'
>;

export interface StatusPillProps {
  label: string;
  /** Semantic theme color used for the dot and the text. */
  tone?: StatusTone;
}

/** Compact status indicator used for vehicle status and sync state. */
export function StatusPill({ label, tone = 'textSecondary' }: StatusPillProps) {
  const theme = useTheme();

  const foreground = theme[tone];
  const background = {
    success: theme.successMuted,
    warning: theme.warningMuted,
    danger: theme.dangerMuted,
    primary: theme.primaryMuted,
    textSecondary: theme.surfaceMuted,
  }[tone];

  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      <View style={[styles.dot, { backgroundColor: foreground }]} />
      <ThemedText type="small" numberOfLines={1} style={{ color: foreground }}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
  },
});
