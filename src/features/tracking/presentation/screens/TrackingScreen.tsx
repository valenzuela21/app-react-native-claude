import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/info-row';
import { InlineBanner } from '@/components/ui/inline-banner';
import { PlateBadge } from '@/components/ui/plate-badge';
import { ScreenHeader } from '@/components/ui/screen-header';
import { StatusPill } from '@/components/ui/status-pill';
import { describePermissionState } from '@/core/geolocation/location.permissions';
import { formatCoordinate, formatSpeed, toUtcIso } from '@/core/geolocation/location.utils';
import { useTrackingStore } from '@/core/store/slices/tracking.slice';
import { BottomTabInset, MaxContentWidth, Spacing, WebTopBarInset } from '@/constants/theme';

import { SyncStatusCard } from '../components/SyncStatusCard';
import { useSyncStatus } from '../hooks/useSyncStatus';

/**
 * GPS tracking screen.
 *
 * The purpose of location access is stated before any permission is requested,
 * as `security.md` §10 requires. Starting and stopping is explicit: the app
 * never collects location without the operator initiating a session.
 */
export function TrackingScreen() {
  const router = useRouter();

  const selectedVehicleId = useTrackingStore((state) => state.selectedVehicleId);
  const selectedVehiclePlate = useTrackingStore((state) => state.selectedVehiclePlate);
  const isTracking = useTrackingStore((state) => state.isTracking);
  const isStarting = useTrackingStore((state) => state.isStarting);
  const permission = useTrackingStore((state) => state.permission);
  const lastCoordinates = useTrackingStore((state) => state.lastCoordinates);
  const sessionCaptureCount = useTrackingStore((state) => state.sessionCaptureCount);
  const invalidFixCount = useTrackingStore((state) => state.invalidFixCount);
  const error = useTrackingStore((state) => state.error);
  const startTracking = useTrackingStore((state) => state.startTracking);
  const stopTracking = useTrackingStore((state) => state.stopTracking);
  const checkPermission = useTrackingStore((state) => state.checkPermission);

  const sync = useSyncStatus();

  useEffect(() => {
    // Reflect permissions changed in system settings while the app was away.
    void checkPermission();
  }, [checkPermission]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ScreenHeader
            title="Seguimiento"
            subtitle="Las ubicaciones se guardan en el dispositivo y se sincronizan cuando hay conexión."
          />

          <Card>
            <ThemedText type="caption" themeColor="textSecondary">
              Vehículo
            </ThemedText>

            {selectedVehicleId ? (
              <>
                {selectedVehiclePlate ? (
                  <PlateBadge plate={selectedVehiclePlate} />
                ) : (
                  <ThemedText type="code">{selectedVehicleId}</ThemedText>
                )}

                {!isTracking ? (
                  <AppButton
                    label="Cambiar vehículo"
                    variant="secondary"
                    size="small"
                    onPress={() => router.push('/')}
                  />
                ) : (
                  <ThemedText type="small" themeColor="textSecondary">
                    Detén el seguimiento para cambiar de vehículo.
                  </ThemedText>
                )}
              </>
            ) : (
              <>
                <ThemedText type="small" themeColor="textSecondary">
                  Selecciona un vehículo de la flota para iniciar un recorrido.
                </ThemedText>
                <AppButton label="Ver flota" onPress={() => router.push('/')} />
              </>
            )}
          </Card>

          <Card>
            <View style={styles.cardHeader}>
              <ThemedText type="caption" themeColor="textSecondary">
                Estado
              </ThemedText>
              <StatusPill
                label={isTracking ? 'Seguimiento activo' : 'Detenido'}
                tone={isTracking ? 'success' : 'textSecondary'}
              />
            </View>

            {permission && permission !== 'granted' ? (
              <InlineBanner tone="warning" message={describePermissionState(permission)} />
            ) : null}

            {lastCoordinates ? (
              <>
                <InfoRow
                  label="Última posición"
                  isMonospaced
                  value={`${formatCoordinate(lastCoordinates.latitude)}, ${formatCoordinate(
                    lastCoordinates.longitude
                  )}`}
                />
                <InfoRow label="Velocidad" value={formatSpeed(lastCoordinates.speed ?? null)} />
                <InfoRow
                  label="Precisión"
                  value={
                    lastCoordinates.accuracy !== undefined
                      ? `± ${Math.round(lastCoordinates.accuracy)} m`
                      : '—'
                  }
                />
                <InfoRow label="Registrada (UTC)" value={toUtcIso(lastCoordinates.timestamp)} />
              </>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Sin posición registrada todavía.
              </ThemedText>
            )}

            {isTracking ? (
              <InfoRow label="Capturas en la sesión" value={`${sessionCaptureCount}`} />
            ) : null}

            {invalidFixCount > 0 ? (
              <InlineBanner
                tone="warning"
                message={`${invalidFixCount} lectura(s) GPS descartadas por no ser válidas.`}
              />
            ) : null}

            {error ? <InlineBanner tone="danger" message={error} /> : null}

            <AppButton
              label={isTracking ? 'Detener seguimiento' : 'Iniciar seguimiento'}
              variant={isTracking ? 'danger' : 'primary'}
              isLoading={isStarting}
              disabled={!selectedVehicleId}
              onPress={() => {
                if (isTracking) {
                  stopTracking();
                } else {
                  void startTracking();
                }
              }}
            />
          </Card>

          <SyncStatusCard
            counts={sync.counts}
            isRunning={sync.isRunning}
            isSyncConfigured={sync.isSyncConfigured}
            lastReport={sync.lastReport}
            onSynchronize={() => void sync.synchronizeNow()}
            onRetryFailed={() => void sync.retryFailed()}
          />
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
});
