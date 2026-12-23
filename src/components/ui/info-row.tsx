import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from '../themed-text';

export interface InfoRowProps {
  label: string;
  value: string;
  /** Renders the value monospaced, for plates, ids and coordinates. */
  isMonospaced?: boolean;
}

/**
 * Label and value row. Previously duplicated in three screens; shared here so
 * alignment and truncation behave the same everywhere.
 */
export function InfoRow({ label, value, isMonospaced = false }: InfoRowProps) {
  return (
    <View style={styles.row}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        {label}
      </ThemedText>
      <ThemedText type={isMonospaced ? 'code' : 'small'} style={styles.value}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 24,
  },
  label: {
    flexShrink: 0,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
  },
});
