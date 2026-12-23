import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type VehiclePage,
  type VehicleQuery,
} from '../entities/vehicle';
import type { VehicleRepository } from '../repositories/vehicle.repository';

/**
 * Lists vehicles for the authenticated account.
 *
 * The company is never passed as a parameter: results are always scoped by the
 * token (`backend-architecture.md` §5.1), and sending a company id as if it
 * granted access is explicitly forbidden by §7.
 */
export async function getVehicles(
  repository: VehicleRepository,
  query: VehicleQuery = {}
): Promise<VehiclePage> {
  const page = Math.max(1, Math.floor(query.page ?? 1));

  // Clamped locally so an oversized page can never be rejected by the backend.
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(query.pageSize ?? DEFAULT_PAGE_SIZE)));

  const plate = query.plate?.trim();

  return repository.getVehicles({
    ...query,
    page,
    pageSize,
    plate: plate && plate.length > 0 ? plate : undefined,
  });
}
