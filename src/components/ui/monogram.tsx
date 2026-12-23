import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '../themed-text';

export interface MonogramProps {
  /** Source text; the first letters of up to two words are used. */
  name: string;
  size?: number;
  /** Solid primary fill, for brand marks rather than avatars. */
  isSolid?: boolean;
}

/** Up to two initials, uppercased. Falls back to a neutral glyph. */
export function toInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);

  if (words.length === 0) {
    return '•';
  }

  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

/** Circular initials badge, used for the brand mark and the account avatar. */
export function Monogram({ name, size = 44, isSolid = false }: MonogramProps) {
  const theme = useTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.container,
        {
          width: size,
          height: size,
          backgroundColor: isSolid ? theme.primary : theme.primaryMuted,
        },
      ]}>
      <ThemedText
        type="smallBold"
        style={{
          color: isSolid ? theme.onPrimary : theme.primary,
          fontSize: Math.round(size / 2.6),
          lineHeight: Math.round(size / 2.1),
        }}>
        {toInitials(name)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
