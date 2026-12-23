import type { NewVehicle, Vehicle, VehiclePage, VehicleQuery } from '../entities/vehicle';

/** Repository contract for vehicle data access. */
export interface VehicleRepository {
  getVehicles(query: VehicleQuery): Promise<VehiclePage>;
  getVehicleById(vehicleId: string): Promise<Vehicle>;
  /**
   * Creates a vehicle.
   *
   * Resolves with `null` when the backend confirmed the creation but its body
   * could not be parsed into a vehicle: the response DTO for `POST /vehicles`
   * is unconfirmed (`backend-architecture.md` §11), and a 201 must not be
   * reported to the user as a failure.
   */
  createVehicle(input: NewVehicle): Promise<Vehicle | null>;
}
