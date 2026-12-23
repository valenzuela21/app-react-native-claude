import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { Radius, Spacing, elevation } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '../themed-text';

/**
 * Shared button. Kept in `src/components/ui` (kebab-case, matching its
 * neighbours) because it is used by more than one feature.
 */

export type AppButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type AppButtonSize = 'medium' | 'small';

export interface AppButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  isLoading?: boolean;
}

export function AppButton({
  label,
  variant = 'primary',
  size = 'medium',
  isLoading = false,
  disabled,
  ...rest
}: AppButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled === true || isLoading;

  const backgroundColor = {
    primary: theme.primary,
    danger: theme.dangerMuted,
    secondary: theme.backgroundElement,
    ghost: 'transparent',
  }[variant];

  const labelColor = {
    primary: theme.onPrimary,
    danger: theme.danger,
    secondary: theme.text,
    ghost: theme.primary,
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.container,
        size === 'small' && styles.small,
        { backgroundColor, borderColor: variant === 'danger' ? theme.danger : theme.borderStrong },
        (variant === 'secondary' || variant === 'danger') && styles.bordered,
        variant === 'primary' && elevation(1, theme.shadow),
        pressed && styles.pressed,
        isDisabled && styles.disabled,
      ]}
      {...rest}>
      {isLoading ? (
        <ActivityIndicator color={labelColor} size="small" />
      ) : (
        <ThemedText type="smallBold" numberOfLines={1} style={{ color: labelColor }}>
          {label}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
  },
  small: {
    minHeight: 36,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.sm,
  },
  bordered: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.45,
  },
});
