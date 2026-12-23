import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/info-row';
import { InlineBanner } from '@/components/ui/inline-banner';
import { MetricGrid, MetricTile } from '@/components/ui/metric-tile';
import { PlateBadge } from '@/components/ui/plate-badge';
import { Skeleton, SkeletonCard } from '@/components/ui/skeleton';
import { StatusPill } from '@/components/ui/status-pill';
import { toUserMessage } from '@/core/api/errors';
import { formatDistance, formatSpeed } from '@/core/geolocation/location.utils';
import { useTrackingStore } from '@/core/store/slices/tracking.slice';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { formatDuration, summarizeTrip } from '@/features/tracking/domain/entities/trip';
import { useRecentLocations } from '@/features/tracking/presentation/hooks/useSyncStatus';

import {
  canTrackVehicle,
  describeVehicleModel,
  describeVehicleStatus,
} from '../../domain/entities/vehicle';
import { toneForStatus } from '../components/VehicleCard';
import { useVehicle } from '../hooks/useVehicles';

/**
 * Vehicle detail.
 *
 * Combines backend vehicle data with locally captured telemetry, so the trip
 * summary stays available offline.
 */
export function VehicleDetailScreen({ vehicleId }: { vehicleId: string }) {
  const router = useRouter();

  const vehicleQuery = useVehicle(vehicleId);
  const recentQuery = useRecentLocations(vehicleId);

  const selectVehicle = useTrackingStore((state) => state.selectVehicle);
  const selectedVehicleId = useTrackingStore((state) => state.selectedVehicleId);

  const vehicle = vehicleQuery.data;
  const records = recentQuery.data ?? [];
  const summary = summarizeTrip(records);
  const isSelected = selectedVehicleId === vehicleId;

  if (vehicleQuery.isLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.content}>
          <Skeleton width={160} height={32} />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      </ThemedView>
    );
  }

  if (vehicleQuery.error || !vehicle) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.content}>
          <InlineBanner
            tone="danger"
            title="No se pudo cargar el vehículo"
            message={
              vehicleQuery.error
                ? toUserMessage(vehicleQuery.error)
                : 'No se encontró el vehículo solicitado.'
            }
            action={
              <AppButton
                label="Reintentar"
                variant="secondary"
                size="small"
                onPress={() => void vehicleQuery.refetch()}
              />
            }
          />
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.hero}>
            <PlateBadge plate={vehicle.plate} size="large" />
            <StatusPill
              label={describeVehicleStatus(vehicle.status)}
              tone={toneForStatus(vehicle.status)}
            />
          </View>

          <ThemedText type="small" themeColor="textSecondary">
            {describeVehicleModel(vehicle)}
          </ThemedText>
        </Card>

        <Card>
          <ThemedText type="caption" themeColor="textSecondary">
            Información
          </ThemedText>
          {vehicle.brand ? <InfoRow label="Marca" value={vehicle.brand} /> : null}
          {vehicle.model ? <InfoRow label="Modelo" value={vehicle.model} /> : null}
          {vehicle.year ? <InfoRow label="Año" value={`${vehicle.year}`} /> : null}
          {vehicle.vin ? <InfoRow label="VIN" value={vehicle.vin} isMonospaced /> : null}
          <InfoRow label="Identificador" value={vehicle.id} isMonospaced />
        </Card>

        <Card>
          <ThemedText type="caption" themeColor="textSecondary">
            Recorrido registrado en este dispositivo
          </ThemedText>

          {records.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Aún no hay ubicaciones capturadas para este vehículo.
            </ThemedText>
          ) : (
            <MetricGrid>
              <MetricTile label="Distancia" value={formatDistance(summary.distanceMeters)} />
              <MetricTile label="Duración" value={formatDuration(summary.durationMs)} />
              <MetricTile label="Puntos" value={`${summary.pointCount}`} />
              <MetricTile label="Vel. promedio" value={formatSpeed(summary.averageSpeed)} />
              <MetricTile label="Vel. máxima" value={formatSpeed(summary.maxSpeed)} />
            </MetricGrid>
          )}
        </Card>

        {canTrackVehicle(vehicle) ? (
          <AppButton
            label={isSelected ? 'Ir al seguimiento' : 'Seleccionar para seguimiento'}
            onPress={() => {
              if (!isSelected) {
                selectVehicle(vehicle.id, vehicle.plate);
              }
              router.push('/tracking');
            }}
          />
        ) : (
          <InlineBanner
            tone="warning"
            message="Solo los vehículos activos pueden iniciar un seguimiento."
          />
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});
