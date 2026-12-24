import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/info-row';
import { InlineBanner } from '@/components/ui/inline-banner';
import { MaxContentWidth, Spacing } from '@/constants/theme';

import type { Company } from '../../domain/entities/company';
import { CompanyForm } from '../components/CompanyForm';

/**
 * Standalone company creation route (`/company/new`).
 *
 * Kept alongside the modal on the company list because it is a real URL: it
 * survives a deep link and a web reload. Both render the same `CompanyForm`, so
 * the request, the validation and the error handling exist only once.
 */
export function CompanyFormScreen() {
  const router = useRouter();
  const [created, setCreated] = useState<{ company: Company | null; name: string } | null>(null);
  // Changing the key discards the previous form state when creating another
  // company, without the form having to expose a reset.
  const [formKey, setFormKey] = useState(0);

  if (created) {
    return (
      <ThemedView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <InlineBanner
            tone="success"
            title="Empresa creada"
            message={`${created.name} quedó registrada y activa.`}
          />

          {created.company ? (
            <Card>
              <ThemedText type="heading">{created.company.name}</ThemedText>
              {created.company.taxId ? (
                <InfoRow label="NIT" value={created.company.taxId} />
              ) : null}
              {created.company.email ? (
                <InfoRow label="Correo" value={created.company.email} />
              ) : null}
              {created.company.phone ? (
                <InfoRow label="Teléfono" value={created.company.phone} />
              ) : null}
              <InfoRow label="Identificador" value={created.company.id} isMonospaced />
            </Card>
          ) : (
            // The 201 body could not be parsed into a company. The creation did
            // succeed, so it is reported as such instead of as an error.
            <ThemedText type="small" themeColor="textSecondary">
              El servidor confirmó la creación pero no devolvió los datos de la empresa en un
              formato que podamos mostrar.
            </ThemedText>
          )}

          <View style={styles.actions}>
            <AppButton
              label="Crear otra empresa"
              variant="secondary"
              onPress={() => {
                setCreated(null);
                setFormKey((key) => key + 1);
              }}
            />
            <AppButton label="Ver empresas" onPress={() => router.replace('/company')} />
            <AppButton label="Volver" variant="ghost" onPress={() => router.back()} />
          </View>
        </ScrollView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <CompanyForm
            key={formKey}
            onCreated={(company, input) =>
              setCreated({ company, name: company?.name ?? input.name.trim() })
            }
            onCancel={() => router.back()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  actions: {
    gap: Spacing.two,
  },
});
