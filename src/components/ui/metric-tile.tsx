import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '../themed-text';

export interface MetricTileProps {
  label: string;
  value: string;
  /** Color for the figure. Defaults to the regular text color. */
  tone?: ThemeColor;
}

/** One figure with its label, laid out as a tile inside a card. */
export function MetricTile({ label, value, tone }: MetricTileProps) {
  const theme = useTheme();

  return (
    <View style={[styles.tile, { backgroundColor: theme.surfaceMuted }]}>
      <ThemedText type="metric" style={tone ? { color: theme[tone] } : undefined}>
        {value}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
        {label}
      </ThemedText>
    </View>
  );
}

/** Responsive wrapper: tiles wrap instead of shrinking past readability. */
export function MetricGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  tile: {
    flexGrow: 1,
    flexBasis: 100,
    minWidth: 100,
    padding: Spacing.three,
    borderRadius: Radius.md,
    gap: Spacing.half,
  },
});
