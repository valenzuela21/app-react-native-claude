import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Monogram } from '@/components/ui/monogram';
import { TextField } from '@/components/ui/text-field';
import { API_URL } from '@/core/config/env';
import { useAuthStore } from '@/core/store/slices/auth.slice';
import { tokenStorage } from '@/core/storage/token.storage';
import { MaxContentWidth, Spacing } from '@/constants/theme';

/**
 * Sign-in screen.
 *
 * The form holds the password in component state only and never logs it. The
 * token is written to secure storage by the auth store, not here.
 */
export function LoginScreen() {
  const signIn = useAuthStore((state) => state.signIn);
  const clearError = useAuthStore((state) => state.clearError);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const error = useAuthStore((state) => state.error);
  const errorField = useAuthStore((state) => state.errorField);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = () => {
    void signIn({ email, password });
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled">
            <View style={styles.content}>
              <View style={styles.header}>
                <Monogram name="Monitoreo Flotas" size={52} isSolid />
                <ThemedText type="title">Monitoreo de Flotas</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Inicia sesión para consultar tus vehículos y registrar recorridos.
                </ThemedText>
              </View>

              <Card style={styles.card}>
                <TextField
                  label="Correo electrónico"
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    if (error) clearError();
                  }}
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  placeholder="usuario@empresa.com"
                  editable={!isSubmitting}
                  errorMessage={errorField === 'email' ? error : null}
                  returnKeyType="next"
                />

                <TextField
                  label="Contraseña"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    if (error) clearError();
                  }}
                  autoCapitalize="none"
                  autoComplete="current-password"
                  autoCorrect={false}
                  secureTextEntry
                  textContentType="password"
                  placeholder="••••••••"
                  editable={!isSubmitting}
                  errorMessage={errorField === 'password' ? error : null}
                  returnKeyType="go"
                  onSubmitEditing={handleSubmit}
                />

                {error && errorField === null ? (
                  <InlineBanner tone="danger" message={error} />
                ) : null}

                <AppButton
                  label="Iniciar sesión"
                  onPress={handleSubmit}
                  isLoading={isSubmitting}
                  disabled={email.length === 0 || password.length === 0}
                />
              </Card>

              {!tokenStorage.isPersistent ? (
                <InlineBanner
                  tone="info"
                  message="En web la sesión no se conserva al recargar la página: el token se mantiene solo en memoria para no almacenarlo en texto plano."
                />
              ) : null}

              {__DEV__ ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
                  API: {API_URL}
                </ThemedText>
              ) : null}
            </View>
          </ScrollView>
        </SafeAreaView>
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
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth / 2,
    gap: Spacing.four,
  },
  header: {
    gap: Spacing.two,
  },
  card: {
    gap: Spacing.three,
    padding: Spacing.four,
  },
  note: {
    textAlign: 'center',
  },
});
