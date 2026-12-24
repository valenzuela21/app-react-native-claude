import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { InlineBanner } from '@/components/ui/inline-banner';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useAuthStore } from '@/core/store/slices/auth.slice';

import type { Company, NewCompany } from '../../domain/entities/company';
import type { NewCompanyField } from '../../domain/usecases/createCompany';
import { describeCreateCompanyError, useCreateCompany } from '../hooks/useCompanies';

/**
 * Company creation form (`POST /api/v1/companies`).
 *
 * Shared by the standalone route and the modal on the company list, so the
 * validation, the payload and the 409/403 handling exist exactly once.
 *
 * The endpoint requires `platform_admin` (§4.2). The role is used here only to
 * explain the restriction before a pointless request is sent — it is not a
 * security boundary: the backend decides, and a 403 is surfaced as such.
 */
export interface CompanyFormProps {
  /**
   * Called once the backend confirmed the creation. `company` is `null` when
   * the 201 body could not be parsed, which is still a success (§11), so the
   * submitted values are passed alongside it.
   */
  onCreated: (company: Company | null, input: NewCompany) => void;
  onCancel: () => void;
  cancelLabel?: string;
  /** Explanatory line above the fields. */
  description?: string;
  /**
   * Reports whether a request is in flight, so a host such as the modal can
   * refuse to dismiss the form mid-submission and lose the outcome.
   */
  onBusyChange?: (isBusy: boolean) => void;
}

export function CompanyForm({
  onCreated,
  onCancel,
  cancelLabel = 'Cancelar',
  description = 'Registra una empresa en la plataforma. La empresa se crea activa.',
  onBusyChange,
}: CompanyFormProps) {
  const mutation = useCreateCompany();
  const role = useAuthStore((state) => state.user?.role ?? 'operator');

  const [name, setName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const isPlatformAdmin = role === 'platform_admin';
  const failure = mutation.error ? describeCreateCompanyError(mutation.error) : null;
  const isSubmitting = mutation.isPending;

  useEffect(() => {
    onBusyChange?.(isSubmitting);
  }, [isSubmitting, onBusyChange]);

  const errorFor = (field: NewCompanyField) =>
    failure && failure.field === field ? failure.message : null;

  const handleSubmit = () => {
    if (isSubmitting) {
      return;
    }

    const input: NewCompany = { name, taxId, email, phone };

    mutation.mutate(input, {
      onSuccess: (company) => onCreated(company, input),
    });
  };

  return (
    <View style={styles.container}>
      {description ? (
        <ThemedText type="small" themeColor="textSecondary">
          {description}
        </ThemedText>
      ) : null}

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
          label={cancelLabel}
          variant="ghost"
          disabled={isSubmitting}
          onPress={onCancel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  card: {
    gap: Spacing.three,
  },
  actions: {
    gap: Spacing.two,
  },
});
