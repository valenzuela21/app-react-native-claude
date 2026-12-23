import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { Radius, Spacing, elevation } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Raised surface used by every screen.
 *
 * Centralizes padding, radius, border and shadow so cards cannot drift apart
 * between features. Passing `onPress` turns it into a pressable row without
 * changing its appearance.
 */

export interface CardProps extends ViewProps {
  /** Highlights the card as the current selection. */
  isSelected?: boolean;
  /** Removes the inner padding, for cards that lay out their own rows. */
  isFlush?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export function Card({
  children,
  style,
  isSelected = false,
  isFlush = false,
  onPress,
  accessibilityLabel,
  ...rest
}: CardProps) {
  const theme = useTheme();

  const surface = [
    styles.card,
    !isFlush && styles.padded,
    {
      backgroundColor: isSelected ? theme.backgroundSelected : theme.backgroundElement,
      borderColor: isSelected ? theme.primary : theme.border,
    },
    elevation(1, theme.shadow),
    style,
  ];

  if (!onPress) {
    return (
      <View style={surface} {...rest}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [...surface, pressed && styles.pressed]}
      {...rest}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.two,
  },
  padded: {
    padding: Spacing.three,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.995 }],
  },
});
