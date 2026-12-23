import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/info-row';
import { InlineBanner } from '@/components/ui/inline-banner';
import { TextField } from '@/components/ui/text-field';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/core/store/slices/auth.slice';

import type { NewCompanyField } from '../../domain/usecases/createCompany';
import { describeCreateCompanyError, useCreateCompany } from '../hooks/useCompanies';

/**
 * Company creation form (`POST /api/v1/companies`).
 *
 * The endpoint requires `platform_admin` (§4.2). The role is used here only to
 * explain the restriction before a pointless request is sent — it is not a
 * security boundary: the backend decides, and a 403 is surfaced as such.
 */
export function CompanyFormScreen() {
  const router = useRouter();
  const mutation = useCreateCompany();
  const role = useAuthStore((state) => state.user?.role ?? 'operator');

  const [name, setName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const isPlatformAdmin = role === 'platform_admin';
  const failure = mutation.error ? describeCreateCompanyError(mutation.error) : null;
  const isSubmitting = mutation.isPending;

  const errorFor = (field: NewCompanyField) =>
    failure && failure.field === field ? failure.message : null;

  const handleSubmit = () => {
    if (isSubmitting) {
      return;
    }

    mutation.mutate({ name, taxId, email, phone });
  };

  if (mutation.isSuccess) {
    const createdName = mutation.data?.name ?? mutation.variables?.name ?? 'La empresa';

    return (
      <ThemedView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <InlineBanner
            tone="success"
            title="Empresa creada"
            message={`${createdName} quedó registrada y activa.`}
          />

          {mutation.data ? (
            <Card>
              <ThemedText type="heading">{mutation.data.name}</ThemedText>
              {mutation.data.taxId ? <InfoRow label="NIT" value={mutation.data.taxId} /> : null}
              {mutation.data.email ? <InfoRow label="Correo" value={mutation.data.email} /> : null}
              {mutation.data.phone ? <InfoRow label="Teléfono" value={mutation.data.phone} /> : null}
              <InfoRow label="Identificador" value={mutation.data.id} isMonospaced />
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
                mutation.reset();
                setName('');
                setTaxId('');
                setEmail('');
                setPhone('');
              }}
            />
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
          <ThemedText type="small" themeColor="textSecondary">
            Registra una empresa en la plataforma. La empresa se crea activa.
          </ThemedText>

          {!isPlatformAdmin ? (
            <InlineBanner
              tone="warning"
              title="Permiso requerido"
              message="Crear empresas está reservado a los administradores de plataforma. Si continúas, el servidor rechazará la solicitud."
            />
          ) : null}

          {failure && failure.field === null ? (
            <InlineBanner tone="danger" message={failure.message} />
          ) : null}

          <Card style={styles.card}>
            <TextField
              label="Nombre"
              isRequired
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (mutation.error) mutation.reset();
              }}
              autoCapitalize="words"
              placeholder="Transportes Norte"
              editable={!isSubmitting}
              errorMessage={errorFor('name')}
              returnKeyType="next"
            />

            <TextField
              label="NIT / Identificación tributaria"
              isRequired
              isMonospaced
              value={taxId}
              onChangeText={(value) => {
                setTaxId(value);
                if (mutation.error) mutation.reset();
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="901987654"
              editable={!isSubmitting}
              errorMessage={errorFor('taxId')}
              helperText="Debe ser único en la plataforma."
              returnKeyType="next"
            />

            <TextField
              label="Correo de contacto"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="contacto@norte.com"
              editable={!isSubmitting}
              errorMessage={errorFor('email')}
              returnKeyType="next"
            />

            <TextField
              label="Teléfono"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoComplete="tel"
              placeholder="3012223344"
              editable={!isSubmitting}
              errorMessage={errorFor('phone')}
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
            />
          </Card>

          <View style={styles.actions}>
            <AppButton
              label="Crear empresa"
              onPress={handleSubmit}
              isLoading={isSubmitting}
              disabled={name.trim().length === 0 || taxId.trim().length === 0}
            />
            <AppButton
              label="Cancelar"
              variant="ghost"
              disabled={isSubmitting}
              onPress={() => router.back()}
            />
          </View>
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
  card: {
    gap: Spacing.three,
  },
  actions: {
    gap: Spacing.two,
  },
});
