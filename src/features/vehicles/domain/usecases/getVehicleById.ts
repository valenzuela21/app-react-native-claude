import type { Vehicle } from '../entities/vehicle';
import type { VehicleRepository } from '../repositories/vehicle.repository';

export async function getVehicleById(
  repository: VehicleRepository,
  vehicleId: string
): Promise<Vehicle> {
  const id = vehicleId.trim();

  if (id.length === 0) {
    throw new Error('A vehicle id is required');
  }

  return repository.getVehicleById(id);
}
