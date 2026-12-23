import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '../themed-text';

export interface PlateBadgeProps {
  plate: string;
  size?: 'small' | 'large';
}

/** License plate rendered as a plate-like badge, monospaced for alignment. */
export function PlateBadge({ plate, size = 'small' }: PlateBadgeProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        size === 'large' && styles.large,
        { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
      ]}>
      <ThemedText type="plate" style={size === 'large' ? styles.largeText : undefined}>
        {plate}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  large: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radius.md,
  },
  largeText: {
    fontSize: 24,
    lineHeight: 32,
  },
});
