import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing, elevation } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { Company, NewCompany } from '../../domain/entities/company';
import { CompanyForm } from './CompanyForm';

/**
 * Company creation in a modal, opened from the company list.
 *
 * `docs/references/navigation.md` §4 reserves modals for temporary workflows
 * and forms, which is exactly this. The form itself is the shared
 * `CompanyForm`, so the modal and the `/company/new` route cannot drift apart.
 *
 * Server rendering: React Native's `Modal` renders nothing while `visible` is
 * false, and on web `react-native-web` only creates its portal behind a DOM
 * check, so this adds nothing to the server-rendered markup and cannot cause a
 * hydration mismatch.
 */
export interface CompanyFormModalProps {
  isVisible: boolean;
  onClose: () => void;
  onCreated: (company: Company | null, input: NewCompany) => void;
}

export function CompanyFormModal({ isVisible, onClose, onCreated }: CompanyFormModalProps) {
  const theme = useTheme();
  // While a creation is in flight the modal refuses to close: unmounting the
  // form would discard the outcome of a request the backend is already
  // processing.
  const [isBusy, setIsBusy] = useState(false);

  const requestClose = () => {
    if (isBusy) return;
    onClose();
  };

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="fade"
      // Android hardware back button.
      onRequestClose={requestClose}>
      <View style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          style={StyleSheet.absoluteFill}
          onPress={requestClose}
        />

        <KeyboardAvoidingView
          style={styles.centered}
          pointerEvents="box-none"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            accessibilityViewIsModal
            style={[
              styles.sheet,
              { backgroundColor: theme.background, borderColor: theme.border },
              elevation(2, theme.shadow),
            ]}>
            <View style={styles.header}>
              <ThemedText type="heading">Nueva empresa</ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                disabled={isBusy}
                onPress={requestClose}
                style={({ pressed }) => [
                  styles.close,
                  { backgroundColor: theme.surfaceMuted },
                  pressed && styles.pressed,
                  isBusy && styles.disabled,
                ]}>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  ✕
                </ThemedText>
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <CompanyForm
                onCreated={onCreated}
                onCancel={requestClose}
                onBusyChange={setIsBusy}
                description="La empresa se crea activa. El NIT debe ser único en la plataforma."
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.three,
  },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    maxHeight: '90%',
    alignSelf: 'center',
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  close: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.45,
  },
});
