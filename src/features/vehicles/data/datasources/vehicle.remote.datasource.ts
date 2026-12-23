import { apiClient } from '@/core/api/axios';
import { VEHICLE_ENDPOINTS } from '@/core/api/endpoints';

import type { CreateVehicleRequestDto } from '../dto/vehicle.dto';

/** Transport for the vehicle endpoints. Returns raw payloads for the repository to parse. */
export const vehicleRemoteDataSource = {
  async list(params: Record<string, string | number>): Promise<unknown> {
    const response = await apiClient.get(VEHICLE_ENDPOINTS.root, { params });
    return response.data;
  },

  async getById(vehicleId: string): Promise<unknown> {
    const response = await apiClient.get(VEHICLE_ENDPOINTS.byId(vehicleId));
    return response.data;
  },

  async create(body: CreateVehicleRequestDto): Promise<unknown> {
    const response = await apiClient.post(VEHICLE_ENDPOINTS.root, body);
    return response.data;
  },
};
