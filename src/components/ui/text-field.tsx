import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from '../themed-text';

export interface TextFieldProps extends TextInputProps {
  label: string;
  /** Validation message. Its presence also marks the field as invalid. */
  errorMessage?: string | null;
  /** Hint shown under the field while there is no error. */
  helperText?: string;
  /** Marks the field as required in the label. */
  isRequired?: boolean;
  /** Renders the value monospaced, for plates and VINs. */
  isMonospaced?: boolean;
}

export function TextField({
  label,
  errorMessage,
  helperText,
  isRequired = false,
  isMonospaced = false,
  style,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const hasError = typeof errorMessage === 'string' && errorMessage.length > 0;

  const borderColor = hasError ? theme.danger : isFocused ? theme.primary : theme.border;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        {isRequired ? (
          <ThemedText type="small" style={{ color: theme.danger }}>
            *
          </ThemedText>
        ) : null}
      </View>

      <TextInput
        // React Native exposes no "invalid" accessibility prop, so the error is
        // folded into the label to make sure screen readers announce it.
        accessibilityLabel={hasError ? `${label}. Error: ${errorMessage}` : label}
        placeholderTextColor={theme.textSecondary}
        onFocus={(event) => {
          setIsFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setIsFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          isMonospaced && styles.monospaced,
          {
            color: theme.text,
            backgroundColor: theme.surfaceMuted,
            borderColor,
            borderWidth: isFocused || hasError ? 1.5 : StyleSheet.hairlineWidth,
          },
          style,
        ]}
        {...rest}
      />

      {hasError ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {errorMessage}
        </ThemedText>
      ) : helperText ? (
        <ThemedText type="small" themeColor="textSecondary">
          {helperText}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
    alignSelf: 'stretch',
  },
  labelRow: {
    flexDirection: 'row',
    gap: Spacing.half,
  },
  input: {
    minHeight: 48,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  monospaced: {
    letterSpacing: 1.2,
  },
});
