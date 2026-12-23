import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { PlateBadge } from '@/components/ui/plate-badge';
import { StatusPill, type StatusTone } from '@/components/ui/status-pill';
import { Spacing } from '@/constants/theme';

import {
  describeVehicleModel,
  describeVehicleStatus,
  type Vehicle,
  type VehicleStatus,
} from '../../domain/entities/vehicle';

export interface VehicleCardProps {
  vehicle: Vehicle;
  onPress?: () => void;
  /** Marks the vehicle currently selected for tracking. */
  isSelected?: boolean;
}

export function toneForStatus(status: VehicleStatus): StatusTone {
  switch (status) {
    case 'active':
      return 'success';
    case 'maintenance':
      return 'warning';
    case 'inactive':
      return 'textSecondary';
  }
}

export function VehicleCard({ vehicle, onPress, isSelected = false }: VehicleCardProps) {
  return (
    <Card
      onPress={onPress}
      isSelected={isSelected}
      accessibilityLabel={`Vehículo ${vehicle.plate}, ${describeVehicleStatus(vehicle.status)}`}>
      <View style={styles.header}>
        <PlateBadge plate={vehicle.plate} />
        <StatusPill
          label={describeVehicleStatus(vehicle.status)}
          tone={toneForStatus(vehicle.status)}
        />
      </View>

      <View style={styles.footer}>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.model}>
          {describeVehicleModel(vehicle)}
        </ThemedText>

        {onPress ? (
          <ThemedText type="small" themeColor="textSecondary" accessibilityElementsHidden>
            ›
          </ThemedText>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  model: {
    flexShrink: 1,
  },
});
