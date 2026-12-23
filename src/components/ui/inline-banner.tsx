import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '../themed-text';

export type BannerTone = 'info' | 'success' | 'warning' | 'danger';

export interface InlineBannerProps {
  message: string;
  tone?: BannerTone;
  /** Optional short title above the message. */
  title?: string;
  /** Rendered under the message, typically a retry button. */
  action?: React.ReactNode;
}

/**
 * Inline message used for errors, permission notices and configuration
 * warnings. Replaces the bare red text each screen used to render on its own.
 */
export function InlineBanner({ message, tone = 'info', title, action }: InlineBannerProps) {
  const theme = useTheme();

  const palette = {
    info: { foreground: theme.primary, background: theme.primaryMuted },
    success: { foreground: theme.success, background: theme.successMuted },
    warning: { foreground: theme.warning, background: theme.warningMuted },
    danger: { foreground: theme.danger, background: theme.dangerMuted },
  }[tone];

  return (
    <View
      accessibilityRole="alert"
      style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={[styles.bar, { backgroundColor: palette.foreground }]} />

      <View style={styles.content}>
        {title ? (
          <ThemedText type="smallBold" style={{ color: palette.foreground }}>
            {title}
          </ThemedText>
        ) : null}

        <ThemedText type="small" style={{ color: palette.foreground }}>
          {message}
        </ThemedText>

        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  bar: {
    width: 3,
  },
  content: {
    flex: 1,
    padding: Spacing.three,
    gap: Spacing.one,
  },
});
