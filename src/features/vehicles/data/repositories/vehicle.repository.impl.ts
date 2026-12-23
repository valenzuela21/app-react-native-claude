import {
  DEFAULT_PAGE_SIZE,
  type NewVehicle,
  type Vehicle,
  type VehiclePage,
  type VehicleQuery,
} from '../../domain/entities/vehicle';
import type { VehicleRepository } from '../../domain/repositories/vehicle.repository';
import { vehicleRemoteDataSource } from '../datasources/vehicle.remote.datasource';
import {
  parseVehicleListResponse,
  parseVehicleResponse,
  toCreateVehiclePayload,
  toVehicleListParams,
} from '../dto/vehicle.dto';

export const vehicleRepository: VehicleRepository = {
  async getVehicles(query: VehicleQuery): Promise<VehiclePage> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;

    const payload = await vehicleRemoteDataSource.list(
      toVehicleListParams({ ...query, page, pageSize })
    );

    const items = parseVehicleListResponse(payload);

    return {
      items,
      // Inferred rather than read from the response: the pagination envelope is
      // unconfirmed, so a full page is treated as "possibly more".
      hasMore: items.length >= pageSize,
      page,
    };
  },

  async getVehicleById(vehicleId: string): Promise<Vehicle> {
    const payload = await vehicleRemoteDataSource.getById(vehicleId);
    return parseVehicleResponse(payload);
  },

  async createVehicle(input: NewVehicle): Promise<Vehicle | null> {
    const payload = await vehicleRemoteDataSource.create(toCreateVehiclePayload(input));

    try {
      return parseVehicleResponse(payload);
    } catch {
      // The 201 body is unconfirmed (§11). The request succeeded — reaching
      // this point means no error status was raised — so the creation is
      // reported as done and the caller refetches instead of failing.
      return null;
    }
  },
};
