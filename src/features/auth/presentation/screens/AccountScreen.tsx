import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/info-row';
import { InlineBanner } from '@/components/ui/inline-banner';
import { MetricGrid, MetricTile } from '@/components/ui/metric-tile';
import { Monogram } from '@/components/ui/monogram';
import { ScreenHeader } from '@/components/ui/screen-header';
import { StatusPill } from '@/components/ui/status-pill';
import { toUserMessage } from '@/core/api/errors';
import { checkApiHealth } from '@/core/api/health';
import { API_URL } from '@/core/config/env';
import { useAuthStore } from '@/core/store/slices/auth.slice';
import { useTrackingStore } from '@/core/store/slices/tracking.slice';
import { BottomTabInset, MaxContentWidth, Spacing, WebTopBarInset } from '@/constants/theme';
import { useSyncStatus } from '@/features/tracking/presentation/hooks/useSyncStatus';

import { describeRole } from '../../domain/entities/user';

/**
 * Account and session screen.
 *
 * Signing out clears the token and the cached server state, so no data from the
 * previous company can be shown to the next user (`security.md` §7).
 */
export function AccountScreen() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const stopTracking = useTrackingStore((state) => state.stopTracking);
  const selectVehicle = useTrackingStore((state) => state.selectVehicle);

  const sync = useSyncStatus();
  // Development-only connectivity probe: a user-triggered check, so it is a
  // mutation rather than a query that would fire on mount.
  const health = useMutation({ mutationFn: checkApiHealth });
  const unsyncedCount = sync.counts.pending + sync.counts.syncing + sync.counts.failed;
  const isPlatformAdmin = user?.role === 'platform_admin';

  const handleSignOut = async () => {
    // Stop capture first so no fix can be written without a session.
    stopTracking();
    selectVehicle(null, null);
    await signOut();
    // Drop every cached response: company-scoped data must not survive into
    // another session.
    queryClient.clear();
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ScreenHeader title="Cuenta" />

          <Card>
            <View style={styles.identity}>
              <Monogram name={user?.name ?? user?.email ?? 'Usuario'} size={48} />

              <View style={styles.identityText}>
                <ThemedText type="heading" numberOfLines={1}>
                  {user?.name ?? 'Usuario'}
                </ThemedText>

                {user?.email ? (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {user.email}
                  </ThemedText>
                ) : null}
              </View>
            </View>

            {user ? <StatusPill label={describeRole(user.role)} tone="primary" /> : null}

            {user?.companyId ? (
              <InfoRow label="Empresa" value={user.companyId} isMonospaced />
            ) : null}
          </Card>

          {/* Visible to every role: per `backend-architecture.md` §4.1 a user
              without `platform_admin` still receives their own company from
              `GET /companies`. */}
          <Card>
            <ThemedText type="caption" themeColor="textSecondary">
              {isPlatformAdmin ? 'Administración de plataforma' : 'Empresa'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {isPlatformAdmin
                ? 'Como administrador de plataforma puedes consultar y registrar empresas.'
                : 'Consulta los datos de la empresa a la que pertenece tu cuenta.'}
            </ThemedText>
            <AppButton
              label={isPlatformAdmin ? 'Ver empresas' : 'Ver mi empresa'}
              variant="secondary"
              onPress={() => router.push('/company')}
            />
            {isPlatformAdmin ? (
              <AppButton
                label="Crear empresa"
                variant="ghost"
                onPress={() => router.push('/company/new')}
              />
            ) : null}
          </Card>

          <Card>
            <ThemedText type="caption" themeColor="textSecondary">
              Datos locales
            </ThemedText>

            <MetricGrid>
              <MetricTile
                label="Sin sincronizar"
                value={`${unsyncedCount}`}
                tone={unsyncedCount > 0 ? 'warning' : undefined}
              />
              <MetricTile label="Sincronizadas" value={`${sync.counts.synced}`} />
            </MetricGrid>

            {unsyncedCount > 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Al cerrar sesión, las ubicaciones sin sincronizar se conservan en este dispositivo y
                se enviarán cuando esta misma cuenta vuelva a iniciar sesión. No se eliminan ni se
                comparten con otras cuentas.
              </ThemedText>
            ) : null}
          </Card>

          {__DEV__ ? (
            <Card>
              <ThemedText type="caption" themeColor="textSecondary">
                Diagnóstico
              </ThemedText>
              <InfoRow label="API" value={API_URL} isMonospaced />
              <InfoRow
                label="Envío GPS"
                value={sync.isSyncConfigured ? 'Configurado' : 'No configurado'}
              />

              {health.data ? (
                <InlineBanner
                  tone={
                    health.data.isReachable && health.data.isDatabaseReady !== false
                      ? 'success'
                      : 'warning'
                  }
                  message={health.data.message}
                />
              ) : null}

              {health.error ? (
                <InlineBanner tone="danger" message={toUserMessage(health.error)} />
              ) : null}

              <AppButton
                label="Probar conexión"
                variant="secondary"
                size="small"
                isLoading={health.isPending}
                onPress={() => health.mutate()}
              />
            </Card>
          ) : null}

          {unsyncedCount > 0 ? (
            <InlineBanner
              tone="info"
              message="Cerrar sesión detiene el seguimiento activo y limpia los datos en caché de tu empresa."
            />
          ) : null}

          <AppButton label="Cerrar sesión" variant="danger" onPress={() => void handleSignOut()} />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    paddingTop: WebTopBarInset + Spacing.two,
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  identityText: {
    flexShrink: 1,
    gap: Spacing.half,
  },
});
