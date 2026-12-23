import { VehicleFormScreen } from '@/features/vehicles/presentation/screens/VehicleFormScreen';

/**
 * `/vehicle/new`.
 *
 * A static segment takes precedence over the sibling `[vehicleId]` route, so
 * this never resolves as a vehicle whose id is "new".
 */
export default function NewVehicleRoute() {
  return <VehicleFormScreen />;
}
