import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { InlineBanner } from '@/components/ui/inline-banner';
import { TextField } from '@/components/ui/text-field';
import { MaxContentWidth, Spacing } from '@/constants/theme';

import { PLATE_MAX_LENGTH, PLATE_MIN_LENGTH } from '../../domain/entities/vehicle';
import type { NewVehicleField } from '../../domain/usecases/createVehicle';
import { describeCreateVehicleError, useCreateVehicle } from '../hooks/useVehicles';

/**
 * Vehicle creation form (`POST /api/v1/vehicles`).
 *
 * Only the fields documented in `backend-architecture.md` §5.2 are collected,
 * and `status` is never part of the form: new vehicles are created `active` by
 * the backend and the client must not send one. No company identifier is
 * collected either — the token defines the tenant (§7).
 *
 * This form is online-only: the offline-first pipeline in this app covers GPS
 * capture, not resource creation, so a request that cannot reach the backend
 * fails visibly instead of being queued.
 */
export function VehicleFormScreen() {
  const router = useRouter();
  const mutation = useCreateVehicle();

  const [plate, setPlate] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [vin, setVin] = useState('');

  const failure = mutation.error ? describeCreateVehicleError(mutation.error) : null;
  const isSubmitting = mutation.isPending;

  const errorFor = (field: NewVehicleField) =>
    failure && failure.field === field ? failure.message : null;

  const handleSubmit = () => {
    if (isSubmitting) {
      return;
    }

    const trimmedYear = year.trim();

    mutation.mutate(
      {
        plate,
        brand,
        model,
        // A non-numeric entry becomes NaN and is rejected by the use case, so
        // the invalid value never reaches the request.
        year: trimmedYear.length > 0 ? Number(trimmedYear) : undefined,
        vin,
      },
      {
        onSuccess: (vehicle) => {
          // Replace, so the back gesture returns to the fleet list instead of
          // re-opening the form the vehicle was just created from.
          if (vehicle) {
            router.replace(`/vehicle/${vehicle.id}`);
            return;
          }

          // The 201 body could not be parsed. The vehicle exists and the list
          // query was invalidated, so returning there shows it.
          router.back();
        },
      }
    );
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.intro}>
            <ThemedText type="small" themeColor="textSecondary">
              El vehículo se registra en tu empresa y queda activo. Solo la placa es obligatoria.
            </ThemedText>
          </View>

          {failure && failure.field === null ? (
            <InlineBanner tone="danger" message={failure.message} />
          ) : null}

          <Card style={styles.card}>
            <TextField
              label="Placa"
              isRequired
              isMonospaced
              value={plate}
              onChangeText={(value) => {
                setPlate(value);
                if (mutation.error) mutation.reset();
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="ABC123"
              maxLength={PLATE_MAX_LENGTH}
              editable={!isSubmitting}
              errorMessage={errorFor('plate')}
              helperText={`Entre ${PLATE_MIN_LENGTH} y ${PLATE_MAX_LENGTH} caracteres. Única dentro de tu empresa.`}
              returnKeyType="next"
            />

            <TextField
              label="Marca"
              value={brand}
              onChangeText={setBrand}
              autoCapitalize="words"
              autoCorrect={false}
              placeholder="Volvo"
              editable={!isSubmitting}
              errorMessage={errorFor('brand')}
              returnKeyType="next"
            />

            <TextField
              label="Modelo"
              value={model}
              onChangeText={setModel}
              autoCapitalize="words"
              autoCorrect={false}
              placeholder="FH16"
              editable={!isSubmitting}
              errorMessage={errorFor('model')}
              returnKeyType="next"
            />

            <TextField
              label="Año"
              value={year}
              onChangeText={setYear}
              keyboardType="number-pad"
              inputMode="numeric"
              placeholder="2022"
              maxLength={4}
              editable={!isSubmitting}
              errorMessage={errorFor('year')}
              returnKeyType="next"
            />

            <TextField
              label="VIN"
              isMonospaced
              value={vin}
              onChangeText={setVin}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="YV2A1B2C3D4E5F6G7"
              editable={!isSubmitting}
              errorMessage={errorFor('vin')}
              helperText="Número de chasis, opcional."
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
            />
          </Card>

          <View style={styles.actions}>
            <AppButton
              label="Registrar vehículo"
              onPress={handleSubmit}
              isLoading={isSubmitting}
              disabled={plate.trim().length === 0}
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
  intro: {
    gap: Spacing.one,
  },
  card: {
    gap: Spacing.three,
  },
  actions: {
    gap: Spacing.two,
  },
});
