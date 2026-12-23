import { apiClient } from '@/core/api/axios';
import { AUTH_ENDPOINTS } from '@/core/api/endpoints';

import type { LoginRequestDto } from '../dto/auth.dto';

/**
 * Transport for the authentication endpoints.
 *
 * This is the only place in the feature that touches HTTP. It returns raw
 * payloads: parsing and validation happen in the repository so the transport
 * stays trivial to swap or mock.
 */
export const authRemoteDataSource = {
  async login(body: LoginRequestDto): Promise<unknown> {
    const response = await apiClient.post(AUTH_ENDPOINTS.login, body);
    return response.data;
  },

  async me(): Promise<unknown> {
    const response = await apiClient.get(AUTH_ENDPOINTS.me);
    return response.data;
  },
};
